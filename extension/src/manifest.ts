import type { ManifestV3Export } from "@crxjs/vite-plugin";

const api = process.env.VITE_API_URL || "http://127.0.0.1:8000";
const manifest: ManifestV3Export = {
  manifest_version: 3,
  name: "FORK AI",
  version: "0.1.0",
  description:
    "One thought. Multiple possibilities. Generate three AI alternatives for any selected text and apply the one you like.",
  icons: {
    "16": "icons/icon.png",
    "48": "icons/icon.png",
    "128": "icons/icon.png",
  },
  action: {
    default_popup: "src/popup/popup.html",
    default_icon: { "16": "icons/icon.png", "48": "icons/icon.png", "128": "icons/icon.png" },
  },
  options_page: "src/options/options.html",
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/content/main.tsx"],
      run_at: "document_idle",
      all_frames: false,
    },
  ],
  permissions: ["storage", "contextMenus", "scripting", "activeTab"],
  host_permissions: [new URL(api).origin + "/*"],
  commands: {
    "fork-selection": {
      suggested_key: { default: "Alt+Shift+F" },
      description: "Fork the selected text with AI",
    },
  },
};

export default manifest;
