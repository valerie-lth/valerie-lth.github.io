/* Numerical illustration of Theorem 3.7 (Liu & Mou, ICLR 2027).
   f0 is a fixed non-convex loss in 2D. Task change = rotation by THETA, so
   f_t(x) = f_{t-1}(W_t x) with W_t a rotation by THETA / N (near-identity when N is large).
   The minimizer moves to x*_t = W_t^{-1} x*_{t-1}. Plain script: defines window.TheoremSim. tools/check-theorem.mjs checks the constants. */
(() => {
const THETA = (125 * Math.PI) / 180;
const BUDGET = 1500;            // total GD steps, the same for every N
const ETA = 0.25;
const WELLS = [                        // [depth, x, y, width]
  [1.0, 2.0, 0.0, 0.85],               // the basin of the old task's minimizer
  [0.45, -0.95, -1.75, 0.6],           // decoy basins
  [0.4, -1.9, 0.75, 0.6],
  [0.35, 0.1, 2.2, 0.55],
  [0.5, 1.22, -1.5, 0.42],              // sits between the old and new minimizers
];
function f0(x, y) {
  let v = 0;
  for (const [a, cx, cy, s] of WELLS) v -= a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  return v;
}
function grad0(x, y) {
  let gx = 0, gy = 0;
  for (const [a, cx, cy, s] of WELLS) {
    const e = (a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s))) / (s * s);
    gx += e * (x - cx); gy += e * (y - cy);
  }
  return [gx, gy];
}
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
// loss after the landscape has turned by angle a: f(x) = f0(R(-a) x)
const loss = (x, y, a) => f0(...rot(x, y, -a));
function grad(x, y, a) { return rot(...grad0(...rot(x, y, -a)), a); }
function minimizer0() {
  let x = 2, y = 0;
  for (let i = 0; i < 5000; i++) { const g = grad0(x, y); x -= 0.2 * g[0]; y -= 0.2 * g[1]; }
  return [x, y];
}
/** Gradient descent through N equal micro-tasks. Returns the path: {x, y, a (landscape angle), task}. */
function run(N, every = 1) {
  let [x, y] = minimizer0();
  const path = [{ x, y, a: 0, task: 0 }], per = Math.floor(BUDGET / N);
  for (let t = 1; t <= N; t++) {
    const a = (THETA * t) / N;
    for (let k = 1; k <= per; k++) {
      const g = grad(x, y, a); x -= ETA * g[0]; y -= ETA * g[1];
      if (k % every === 0 || k === per) path.push({ x, y, a, task: t });
    }
  }
  const [mx, my] = rot(...minimizer0(), THETA);
  return { path, x, y, target: [mx, my], dist: Math.hypot(x - mx, y - my), loss: loss(x, y, THETA), best: loss(mx, my, THETA) };
}
globalThis.TheoremSim = { THETA, BUDGET, ETA, f0, grad0, minimizer0, run };
})();
