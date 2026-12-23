// Checks the constants quoted on the page. Run: node tools/check-theorem.mjs
import '../assets/js/theorem-sim.js';
const { grad0, minimizer0, run, THETA, ETA } = globalThis.TheoremSim;
const h = 1e-4, [mx, my] = minimizer0(), R = Math.hypot(mx, my);
const eig = (x, y) => { const a = (grad0(x + h, y)[0] - grad0(x - h, y)[0]) / (2 * h), b = (grad0(x, y + h)[0] - grad0(x, y - h)[0]) / (2 * h), d = (grad0(x, y + h)[1] - grad0(x, y - h)[1]) / (2 * h); const m = (a + d) / 2, q = Math.hypot((a - d) / 2, b); return [m - q, m + q]; };
let beta = 0; for (let x = -4; x <= 4; x += .02) for (let y = -4; y <= 4; y += .02) { const e = eig(x, y); beta = Math.max(beta, Math.abs(e[0]), Math.abs(e[1])); }
const minEig = r => { let m = 9; for (let q = 0; q <= r + 1e-9; q += r / 40) for (let i = 0; i < 180; i++) m = Math.min(m, eig(mx + q * Math.cos(i * Math.PI / 90), my + q * Math.sin(i * Math.PI / 90))[0]); return m; };
let r = .05; while (minEig(r + .01) > 0.02) r += .01;
const c = 0.1, bound = (r - c) / (2 * (r - c) + R), maxStep = 2 * Math.asin(bound / 2);
console.log({ minimizer: [mx, my], R, beta, eta_ok: ETA <= 1 / beta, r, mu: minEig(r), c, bound, maxStepDeg: maxStep * 180 / Math.PI, N_guaranteed: Math.ceil(THETA / maxStep) });
for (const N of [1, 2, 3, 4, 5, 8, 10, 15, 20, 30, 50]) { const o = run(N); console.log(N, 'dist', o.dist.toFixed(3), 'loss', o.loss.toFixed(3), 'best', o.best.toFixed(3)); }
