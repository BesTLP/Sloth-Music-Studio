/**
 * Authentic WeChat Read (微信读书仿真翻页) Finger-Locked 3D Cylindrical Curl Kinematics
 * Ported cleanly from BesTLP/sloth-music-library (conicalBookReader.ts):
 *  - 3 spine-hinge constraint circles prevent tearing/stretching off the binding edge.
 *  - Spine-Taut Angle Relaxation smoothly relaxes ny -> 0 near top/bottom spine corners
 *    so the cylindrical curl radius NEVER collapses diagonally -> ZERO sawtooth jaggies.
 */

const HALF_PI = Math.PI * 0.5;

export function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface WeChatFoldUniforms {
  mx: number;
  my: number;
  nx: number;
  ny: number;
  radius: number;
  travel: number;
}

/**
 * Clamp the grabbed corner pointer (rawX, rawY) inside the physical spine-hinge constraint envelope.
 * Page space: x in [0, 1] (spine at x = 0, fore-edge at x = 1), y in [-halfH, +halfH].
 * Folded pointer sweeps from x = +1.0 (resting right) across spine x = 0 to x = -1.0 (fully turned left).
 */
export function clampWeChatTarget(
  dir: 1 | -1,
  cy: number,
  rawX: number,
  rawY: number,
  halfH: number,
): { x: number; y: number } {
  let x = rawX;
  let y = rawY;

  if (dir > 0) x = Math.min(0.999, Math.max(-1.0, x));
  else x = Math.max(-0.999, Math.min(1.0, x));

  const acrossFrac = dir > 0 ? clampVal((1.0 - x) * 0.5, 0, 1) : clampVal((x + 1.0) * 0.5, 0, 1);
  const maxVerticalDelta = halfH * 0.85 * Math.pow(1.0 - acrossFrac, 0.45);
  y = clampVal(y, cy - maxVerticalDelta, cy + maxVerticalDelta);
  y = clampVal(y, -halfH, halfH);

  // Spine-circle 1: distance from mid-spine point (0, cy) <= 1.0
  const dMid = Math.hypot(x, y - cy);
  if (dMid > 0.999) {
    const s = 0.999 / dMid;
    x *= s;
    y = cy + (y - cy) * s;
  }

  // Spine-circle 2: distance from top spine hinge (0, +halfH)
  const rTop = Math.hypot(1.0, cy - halfH) - 0.001;
  const dTop = Math.hypot(x, y - halfH);
  if (dTop > rTop) {
    const s = rTop / dTop;
    x *= s;
    y = halfH + (y - halfH) * s;
  }

  // Spine-circle 3: distance from bottom spine hinge (0, -halfH)
  const rBot = Math.hypot(1.0, cy + halfH) - 0.001;
  const dBot = Math.hypot(x, y + halfH);
  if (dBot > rBot) {
    const s = rBot / dBot;
    x *= s;
    y = -halfH + (y + halfH) * s;
  }

  return { x, y };
}

/**
 * Compute exact fold line midpoint (mx, my), unit normal (nx, ny), and silky cylindrical roll radius
 * with Spine-Taut Angle Relaxation so the fold never kinks against the top/bottom spine corners.
 */
export function computeWeChatFoldUniforms(
  dir: 1 | -1,
  cy: number,
  px: number,
  py: number,
  halfH: number,
): WeChatFoldUniforms {
  const cx = dir;
  const vx = cx - px;
  const vy = cy - py;
  const travel = Math.hypot(vx, vy);

  if (travel < 1e-4) {
    return { mx: cx, my: cy, nx: dir, ny: 0, radius: 0, travel: 0 };
  }

  let nx = vx / travel;
  let ny = vy / travel;
  const mx = (cx + px) * 0.5;
  const my = (cy + py) * 0.5;

  // Lush silky curl cylinder radius (~0.095 mid-turn -> spans 8-9 high-res mesh columns)
  const desiredR = Math.min(0.095, travel * 0.34);
  const reqClear = HALF_PI * desiredR + 0.008;

  const spineClearanceFor = (testNx: number, testNy: number) => {
    const clearTop = mx * testNx + (my - halfH) * testNy;
    const clearBot = mx * testNx + (my + halfH) * testNy;
    return Math.min(clearTop, clearBot);
  };

  let clearance = spineClearanceFor(nx, ny);

  // SPINE-TAUT ANGLE RELAXATION:
  // If a steep diagonal pull brings the crease too close to a top/bottom spine corner,
  // smoothly relax ny -> 0 (just as real bound paper pulls taut against the binding!)
  if (clearance < reqClear && Math.abs(ny) > 1e-4) {
    const vertClear = spineClearanceFor(dir, 0);
    if (vertClear >= reqClear) {
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 10; iter += 1) {
        const mid = (lo + hi) * 0.5;
        const tNy = ny * mid;
        const tNx = dir * Math.sqrt(Math.max(0, 1 - tNy * tNy));
        if (spineClearanceFor(tNx, tNy) >= reqClear) lo = mid;
        else hi = mid;
      }
      ny *= lo;
      nx = dir * Math.sqrt(Math.max(0, 1 - ny * ny));
      clearance = spineClearanceFor(nx, ny);
    } else {
      nx = dir;
      ny = 0;
      clearance = vertClear;
    }
  }

  const rSpine = Math.max(0, (clearance - 0.002) / HALF_PI);
  const radius = Math.max(0, Math.min(desiredR, rSpine));

  return { mx, my, nx, ny, radius, travel };
}

/**
 * Evaluate WeChat Read smooth flight arc at normalized time u in [0, 1].
 */
export function evalWeChatFlight(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  dir: 1 | -1,
  cornerY: number,
  arcY: number,
  uRaw: number,
  halfH: number,
): { x: number; y: number } {
  const u = clampVal(uRaw, 0, 1);
  // Smooth quadratic in-out easing (exact match to conicalBookReader.ts!)
  const k = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const rawX = fromX + (toX - fromX) * k;
  const rawY = fromY + (toY - fromY) * k + Math.sin(k * Math.PI) * arcY;
  return clampWeChatTarget(dir, cornerY, rawX, rawY, halfH);
}
