import { describe, expect, it } from "vitest";
import { choicePlacement, clampPanelToViewport, wordCountOf } from "../src/lib/position";

const VIEWPORT = { width: 1280, height: 800 };

describe("clampPanelToViewport", () => {
  it("places the panel below the selection when there is room", () => {
    const anchor = { top: 100, left: 100, width: 200, height: 20, bottom: 120, right: 300 };
    const pos = clampPanelToViewport(anchor, { width: 400, height: 500 }, VIEWPORT);
    expect(pos.top).toBe(130);
    expect(pos.left).toBe(100);
  });

  it("flips above when there is no room below", () => {
    const anchor = { top: 700, left: 100, width: 200, height: 20, bottom: 720, right: 300 };
    const pos = clampPanelToViewport(anchor, { width: 400, height: 300 }, VIEWPORT);
    expect(pos.top + 300).toBeLessThanOrEqual(700);
  });

  it("clamps horizontally inside the viewport", () => {
    const anchor = { top: 100, left: 1200, width: 60, height: 20, bottom: 120, right: 1260 };
    const pos = clampPanelToViewport(anchor, { width: 400, height: 300 }, VIEWPORT);
    expect(pos.left + 400).toBeLessThanOrEqual(1280 - 10);
    expect(pos.left).toBeGreaterThanOrEqual(10);
  });

  it("never leaves the viewport on tiny screens", () => {
    const small = { width: 320, height: 400 };
    const anchor = { top: 380, left: 300, width: 20, height: 10, bottom: 390, right: 320 };
    const pos = clampPanelToViewport(anchor, { width: 300, height: 350 }, small);
    expect(pos.left).toBeGreaterThanOrEqual(10);
    expect(pos.top).toBeGreaterThanOrEqual(10);
    expect(pos.left + 300).toBeLessThanOrEqual(320);
    expect(pos.top + 350).toBeLessThanOrEqual(400);
  });
});

describe("wordCountOf", () => {
  it("counts words", () => {
    expect(wordCountOf("one two three")).toBe(3);
    expect(wordCountOf("   ")).toBe(0);
    expect(wordCountOf("नमस्ते दुनिया")).toBe(2);
  });
});

describe("quick choices", () => {
  const anchor = { top:300, bottom:320, left:100, right:300, width:200, height:20 };
  it("opens to the right", () => {
    expect(choicePlacement(anchor, VIEWPORT).locate(420).left).toBe(310);
  });
  it("switches sides near the right edge", () => {
    const box = choicePlacement({...anchor,left:900,right:1100},VIEWPORT);
    expect(box.locate(420).left + box.width).toBe(890);
  });
  it("limits height below wide text", () => {
    const box = choicePlacement({...anchor,right:1200},VIEWPORT);
    expect(box.locate(box.maxHeight).top).toBe(330);
    expect(box.maxHeight).toBe(460);
  });
});
