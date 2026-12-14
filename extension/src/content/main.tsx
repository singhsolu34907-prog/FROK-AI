import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { choicePlacement } from "../lib/position";
import { captureSelection, type CapturedSelection } from "../lib/selection";
import { getSettings, isExcluded } from "../lib/storage";
import type { ContentMessage } from "../lib/messaging";
import { Panel } from "./ui/Panel";
import panelCss from "./panel.css?inline";

const HOST_ID = "fork-ai-panel-host";
const TOAST_ID = "fork-ai-toast-host";

let panelHost: HTMLDivElement | null = null;
let panelRoot: Root | null = null;
let currentCap: CapturedSelection | null = null;
let revision = 0;
let timer = 0;
let observer: ResizeObserver | undefined;
let toastHost: HTMLDivElement | null = null;

function makeShadowHost(id: string): { host: HTMLDivElement; shadow: ShadowRoot; mount: HTMLDivElement } {
  const host = document.createElement("div");
  host.id = id;
  host.style.cssText = "all:initial;position:fixed;z-index:2147483647;pointer-events:none;";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = panelCss;
  shadow.appendChild(style);
  const mount = document.createElement("div");
  mount.style.cssText = "all:initial;";
  shadow.appendChild(mount);
  document.documentElement.appendChild(host);
  return { host, shadow, mount };
}

function closePanel() {
  revision++;
  clearTimeout(timer);
  observer?.disconnect();
  if (panelRoot) {
    panelRoot.unmount();
    panelRoot = null;
  }
  panelHost?.remove();
  panelHost = null;
  currentCap = null;
}

function reposition() {
  if (!panelHost || !currentCap) return;
  const el = panelHost.shadowRoot?.querySelector("[data-fork-panel]") as HTMLElement | null;
  if (!el) return;
  const layout = choicePlacement(currentCap.rect, { width: innerWidth, height: innerHeight });
  el.style.width = layout.width + "px";
  el.style.maxHeight = layout.maxHeight + "px";
  const pos = layout.locate(el.offsetHeight);
  panelHost.style.visibility = "visible";
  panelHost.style.left = `${pos.left}px`;
  panelHost.style.top = `${pos.top}px`;
}

async function openPanel(auto = false): Promise<string | undefined> {
  const id = ++revision;
  clearTimeout(timer);
  const settings = await getSettings();
  if (id !== revision || (auto && !settings.autoLive)) return "Selection changed. Select the text again.";
  if (document.activeElement instanceof HTMLInputElement && document.activeElement.type === "password") return "Password fields are private.";
  if (isExcluded(window.location.hostname, settings.exclusions)) return "This website is excluded in FORK AI Settings.";
  const cap = captureSelection();
  if (!cap || !cap.text.trim()) {
    if (!auto) showToast("Select some text first — then press Alt+Shift+F");
    return "Select text on the webpage first, then open FORK AI.";
  }
  if (!auto && panelHost?.isConnected && currentCap && currentCap.text === cap.text &&
      currentCap.field === cap.field && currentCap.editor === cap.editor &&
      currentCap.start === cap.start && currentCap.startOffset === cap.startOffset &&
      currentCap.rect.top === cap.rect.top && currentCap.rect.left === cap.rect.left) {
    reposition();
    return;
  }
  if (auto && !cap.rect.height) return;
  closePanel();
  currentCap = cap;
  const { host, mount } = makeShadowHost(HOST_ID);
  panelHost = host;
  host.style.visibility = "hidden";
  observer = new ResizeObserver(reposition);
  mount.style.pointerEvents = "auto";
  panelRoot = createRoot(mount);
  const root = panelRoot;
  flushSync(() => root.render(
    <Panel
      cap={cap}
      settings={settings}
      onClose={closePanel}
      registerMeasure={el => { if (el) observer?.observe(el); reposition(); }}
    />,
  ));
  reposition();
  const panel = host.shadowRoot?.querySelector<HTMLElement>("[data-fork-panel]");
  if (!panel) return "Could not display the suggestions.";
  if (!auto) panel.focus({ preventScroll: true });
}

function showToast(message: string) {
  toastHost?.remove();
  const { host, shadow } = makeShadowHost(TOAST_ID);
  toastHost = host;
  const box = document.createElement("div");
  box.className = "fork-root";
  box.style.cssText =
    "background:var(--bg,#101114);color:var(--fg,#F8FAFC);border:1px solid rgba(139,92,246,.5);border-radius:12px;padding:10px 14px;font:500 12px Inter,system-ui,sans-serif;box-shadow:0 16px 40px rgba(0,0,0,.5);pointer-events:none;";
  box.textContent = message;
  box.style.setProperty("--bg", "#101114");
  box.style.setProperty("--fg", "#F8FAFC");
  shadow.appendChild(box);
  host.style.left = `${Math.max(10, window.innerWidth / 2 - 140)}px`;
  host.style.top = `${Math.max(10, window.innerHeight - 80)}px`;
  window.setTimeout(() => {
    box.style.transition = "opacity .3s";
    box.style.opacity = "0";
    window.setTimeout(() => host.remove(), 320);
    if (toastHost === host) toastHost = null;
  }, 2400);
}

// Only act on completed user selections, never on programmatic selection changes.
let selecting = false;
function scheduleChoices() {
  clearTimeout(timer);
  timer = window.setTimeout(() => void openPanel(true), 200);
}
document.addEventListener("pointerdown", e => {
  selecting = e.isTrusted && e.button === 0 && !panelHost?.contains(e.target as Node);
  if (selecting) closePanel();
}, true);
document.addEventListener("pointerup", e => {
  if (selecting && e.isTrusted) scheduleChoices();
  selecting = false;
}, true);
document.addEventListener("pointercancel", () => { selecting = false; }, true);
document.addEventListener("keyup", e => {
  if (!e.isTrusted || e.target === panelHost) return;
  if ((e.shiftKey && /^(Arrow|Home|End|Page)/.test(e.key)) ||
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a")) scheduleChoices();
}, true);

// --- triggers -------------------------------------------------------------
chrome.runtime.onMessage.addListener((msg: ContentMessage, _sender, reply) => {
  if (msg.type === "fork:visible") {
    reply({ visible: !!panelHost?.isConnected });
    return false;
  }
  if (msg.type !== "fork:trigger" && msg.type !== "ui:open-popup") return false;
  void openPanel().then(
    error => reply(error ? { ok: false, error } : { ok: true }),
    () => reply({ ok: false, error: "Could not open FORK AI. Refresh the page and retry." }),
  );
  return true;
});

document.addEventListener(
  "keydown",
  (e) => {
    if (e.target === panelHost) return;
    if (e.key === "Escape" || e.key.length === 1 || /^(Backspace|Delete|Enter|Arrow|Home|End|Page|Tab)/.test(e.key)) closePanel();
    if (e.altKey && e.shiftKey && (e.key === "f" || e.key === "F")) {
      e.preventDefault();
      e.stopPropagation();
      void openPanel();
    }
  },
  true,
);

// Re-open after theme change from inside the panel.
document.addEventListener("fork-ai:reopen", () => void openPanel());

window.addEventListener("resize", reposition);
window.addEventListener("scroll", e => {
  if (!panelHost || e.composedPath().includes(panelHost)) return;
  const rect = currentCap?.field?.getBoundingClientRect() ?? captureSelection()?.rect;
  if (!rect || !currentCap || rect.bottom < 0 || rect.top > innerHeight) return closePanel();
  currentCap.rect = rect;
  reposition();
}, true);

// SPA navigation: tear down UI when the URL changes.
let lastUrl = window.location.href;
window.setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    closePanel();

  }
}, 800);
