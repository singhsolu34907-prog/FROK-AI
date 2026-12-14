export interface RectLike {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Point {
  top: number;
  left: number;
}

/**
 * Position the floating panel near the selection, fully clamped inside the
 * viewport. Pure function — unit tested in tests/position.test.ts.
 */
export function clampPanelToViewport(
  anchor: RectLike,
  panel: Size,
  viewport: Size,
  gap = 10,
): Point {
  const vw = Math.max(0, viewport.width);
  const vh = Math.max(0, viewport.height);
  const pw = Math.min(panel.width, vw);
  const ph = Math.min(panel.height, vh);

  // Prefer below the selection; flip above if there is no room below.
  let top = anchor.bottom + gap;
  if (top + ph > vh - gap) {
    const above = anchor.top - ph - gap;
    top = above >= gap ? above : Math.max(gap, vh - ph - gap);
  }

  // Prefer aligned to the left edge of the selection; flip if overflowing right.
  let left = anchor.left;
  if (left + pw > vw - gap) {
    left = Math.max(gap, anchor.right - pw);
  }
  if (left + pw > vw - gap) left = Math.max(gap, vw - pw - gap);

  return {
    top: Math.min(Math.max(top, gap), Math.max(gap, vh - ph - gap)),
    left: Math.min(Math.max(left, gap), Math.max(gap, vw - pw - gap)),
  };
}

export function wordCountOf(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

export function choicePlacement(anchor: RectLike, viewport: Size) {
  const gap = 10;
  const width = Math.min(360, viewport.width - 2 * gap);
  const right = viewport.width - anchor.right - 2 * gap;
  const left = anchor.left - 2 * gap;
  const side = Math.max(left, right) >= 286;
  const useRight = right >= width || right >= left;
  const available = useRight ? right : left;
  const below = viewport.height - anchor.bottom - 2 * gap;
  const above = anchor.top - 2 * gap;
  const useBelow = below >= 400 || below >= above;
  const height = Math.min(580, viewport.height - 2 * gap);
  const maxHeight = side ? height : Math.min(height, Math.max(120, above, below));
  const w = side ? Math.min(width, available) : width;
  return {
    width: w, maxHeight,
    locate(h: number) {
      const x = side ? (useRight ? anchor.right + gap : anchor.left - gap - w) : anchor.left;
      const y = side ? anchor.top : useBelow ? anchor.bottom + gap : anchor.top - gap - h;
      return {
        left: Math.max(gap, Math.min(x, viewport.width - gap - w)),
        top: Math.max(gap, Math.min(y, viewport.height - gap - h)),
      };
    },
  };
}
