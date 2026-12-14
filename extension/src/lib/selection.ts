/**
 * Selection capture & safe replacement engine.
 *
 * Handles: <textarea>, <input>, contenteditable, read-only page text.
 * Never touches password fields. Snapshots the original content so we can
 * (a) warn instead of overwriting if the text changed while the panel was
 * open, and (b) offer one-click Undo.
 */

export type SelectionKind = "field" | "contenteditable" | "readonly";

export interface RectSnapshot {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

export interface CapturedSelection {
  kind: SelectionKind;
  text: string;
  rect: RectSnapshot;
  // field
  field?: HTMLTextAreaElement | HTMLInputElement;
  start?: number;
  end?: number;
  originalValue?: string;
  // contenteditable
  editor?: HTMLElement;
  startOffset?: number;
  endOffset?: number;
  originalEditorText?: string;
}

export type ApplyResult =
  | { ok: true }
  | { ok: false; reason: "changed" | "detached" | "readonly"; message: string };

function isPasswordField(el: Element | null): boolean {
  return el instanceof HTMLInputElement && el.type === "password";
}

export function findEditableAncestor(node: Node | null): HTMLElement | null {
  let el = node instanceof Element ? node : node?.parentElement ?? null;
  while (el) {
    if (isPasswordField(el)) return null;
    if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
      if (el.readOnly || el.disabled) return null;
      return el;
    }
    if ((el as HTMLElement).isContentEditable) return el as HTMLElement;
    el = el.parentElement;
  }
  return null;
}

function rectOf(r: { top: number; left: number; width: number; height: number }): RectSnapshot {
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
    bottom: r.top + r.height,
    right: r.left + r.width,
  };
}

/** Compute [start, end) character offsets of `range` within root's textContent. */
export function offsetsWithin(root: Node, range: Range): { start: number; end: number } {
  const pre = range.cloneRange();
  pre.selectNodeContents(root);
  pre.setEnd(range.startContainer, range.startOffset);
  const start = pre.toString().length;
  return { start, end: start + range.toString().length };
}

/** Build a Range from character offsets within root's text nodes. */
export function rangeFromOffsets(root: Node, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let remaining = start;
  let startNode: Text | null = null;
  let startOff = 0;
  let endNode: Text | null = null;
  let endOff = 0;
  let acc = 0;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const len = node.data.length;
    if (!startNode && remaining <= len) {
      startNode = node;
      startOff = remaining;
    }
    if (startNode && acc + len >= end) {
      endNode = node;
      endOff = end - acc;
      break;
    }
    acc += len;
    remaining -= len;
    node = walker.nextNode() as Text | null;
  }
  if (!startNode) return null;
  if (!endNode) {
    endNode = startNode;
    endOff = startNode.data.length;
  }
  const r = document.createRange();
  try {
    r.setStart(startNode, startOff);
    r.setEnd(endNode, endOff);
  } catch {
    return null;
  }
  return r;
}

/** React-friendly value setter for controlled inputs. */
export function setFieldValue(field: HTMLTextAreaElement | HTMLInputElement, value: string): void {
  const proto =
    field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor?.set) descriptor.set.call(field, value);
  else field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

export function captureSelection(): CapturedSelection | null {
  // 1) Native field selection (window.getSelection does not see inside inputs).
  const active = document.activeElement;
  if (
    (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) &&
    !isPasswordField(active) &&
    !active.readOnly &&
    active.selectionStart !== null &&
    active.selectionEnd !== null &&
    active.selectionStart !== active.selectionEnd
  ) {
    const start = active.selectionStart;
    const end = active.selectionEnd;
    const text = active.value.slice(start, end);
    if (!text.trim()) return null;
    const r = active.getBoundingClientRect();
    return {
      kind: "field",
      text,
      rect: rectOf(r),
      field: active,
      start,
      end,
      originalValue: active.value,
    };
  }

  // 2) DOM selection (contenteditable or read-only page text).
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const text = range.toString();
  if (!text.trim()) return null;

  const editable = findEditableAncestor(range.commonAncestorContainer);
  const rect = range.getBoundingClientRect();
  const rectSnap = rectOf(
    rect.width === 0 && rect.height === 0
      ? (editable?.getBoundingClientRect() ?? rect)
      : rect,
  );

  if (editable && (editable instanceof HTMLTextAreaElement || editable instanceof HTMLInputElement)) {
    // Selection started in a field but activeElement moved; treat as readonly-safe fallback.
    return { kind: "readonly", text, rect: rectSnap };
  }
  if (editable) {
    const { start, end } = offsetsWithin(editable, range);
    return {
      kind: "contenteditable",
      text,
      rect: rectSnap,
      editor: editable,
      startOffset: start,
      endOffset: end,
      originalEditorText: editable.textContent ?? "",
    };
  }
  return { kind: "readonly", text, rect: rectSnap };
}

/** Replace the originally selected text with `newText`. Warns on drift. */
export function applyReplacement(cap: CapturedSelection, newText: string): ApplyResult {
  if (cap.kind === "readonly") {
    return { ok: false, reason: "readonly", message: "This text is not editable — use Copy instead." };
  }
  if (cap.kind === "field" && cap.field) {
    const f = cap.field;
    if (!f.isConnected) {
      return { ok: false, reason: "detached", message: "The input was removed from the page. Copied instead." };
    }
    const cur = f.value;
    const currentSlice = cur.slice(cap.start ?? 0, cap.end ?? 0);
    if (currentSlice !== cap.text) {
      return {
        ok: false,
        reason: "changed",
        message: "The text changed while the panel was open — not overwritten. Copy the version instead.",
      };
    }
    const next = cur.slice(0, cap.start) + newText + cur.slice(cap.end);
    setFieldValue(f, next);
    try {
      f.focus();
      f.selectionStart = cap.start ?? 0;
      f.selectionEnd = (cap.start ?? 0) + newText.length;
    } catch {
      /* ignore */
    }
    return { ok: true };
  }
  if (cap.kind === "contenteditable" && cap.editor) {
    const ed = cap.editor;
    if (!ed.isConnected) {
      return { ok: false, reason: "detached", message: "The editor was removed from the page. Copied instead." };
    }
    const current = ed.textContent ?? "";
    if (current !== cap.originalEditorText) {
      return {
        ok: false,
        reason: "changed",
        message: "The text changed while the panel was open — not overwritten. Copy the version instead.",
      };
    }
    const range = rangeFromOffsets(ed, cap.startOffset ?? 0, cap.endOffset ?? 0);
    if (!range) {
      return { ok: false, reason: "changed", message: "Could not locate the original selection anymore." };
    }
    range.deleteContents();
    const node = document.createTextNode(newText);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    ed.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: newText }));
    return { ok: true };
  }
  return { ok: false, reason: "readonly", message: "Unsupported target." };
}

/** One-click undo: restore the snapshot, but only if nothing else changed it. */
export function restoreOriginal(cap: CapturedSelection, appliedText: string): ApplyResult {
  if (cap.kind === "field" && cap.field) {
    const f = cap.field;
    if (!f.isConnected) return { ok: false, reason: "detached", message: "The input was removed from the page." };
    const expected = (cap.originalValue ?? "").slice(0, cap.start) + appliedText + (cap.originalValue ?? "").slice(cap.end);
    if (f.value !== expected) {
      return { ok: false, reason: "changed", message: "The field changed again — undo skipped to avoid overwriting." };
    }
    setFieldValue(f, cap.originalValue ?? "");
    return { ok: true };
  }
  if (cap.kind === "contenteditable" && cap.editor) {
    const ed = cap.editor;
    if (!ed.isConnected) return { ok: false, reason: "detached", message: "The editor was removed from the page." };
    const orig = cap.originalEditorText ?? "";
    const expected = orig.slice(0, cap.startOffset) + appliedText + orig.slice(cap.endOffset);
    if ((ed.textContent ?? "") !== expected) {
      return { ok: false, reason: "changed", message: "The editor changed again — undo skipped to avoid overwriting." };
    }
    const range = rangeFromOffsets(ed, cap.startOffset ?? 0, (cap.startOffset ?? 0) + appliedText.length);
    if (!range) return { ok: false, reason: "changed", message: "Could not locate the applied text anymore." };
    range.deleteContents();
    const node = document.createTextNode(cap.text);
    range.insertNode(node);
    ed.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: cap.text }));
    return { ok: true };
  }
  return { ok: false, reason: "readonly", message: "Nothing to undo." };
}
