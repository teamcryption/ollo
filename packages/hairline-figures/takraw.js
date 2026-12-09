/**
 * Takraw ball: a woven rattan ball, its six strands crossing in the open
 * pentagons of the weave, bouncing over its own shadow on the court. The
 * pointer calls for it: the nearer it comes, the higher the ball springs and
 * the more it leans toward the pointer, the weave turning as it rises. At
 * rest the ball hangs a little off the ground mid-bounce, bright. The slider
 * is the reach: how far off the pointer is felt.
 *
 * The pattern: a continuous answer on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 22, Z0 = 12, Z1 = 70, LEAN = 18, PHI = 1.618;
const AXES = [[0, 1, PHI], [0, 1, -PHI], [1, PHI, 0], [1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function basis(d) { let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = [1, 0, 0]; u = nrm(u); return [u, cross(u, d)]; }
function ring3(P, c, d, r, n = 28) {
  const [u, v] = basis(d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r; return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]); });
}
function arc(P, c, d, r, V, n = 56) {
  const [u, v] = basis(d), pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, w = [0, 1, 2].map((j) => Math.cos(t) * u[j] + Math.sin(t) * v[j]); pts.push({ w, s: P(c[0] + r * w[0], c[1] + r * w[1], c[2] + r * w[2]) }); }
  const k = pts.findIndex((q) => dot(q.w, V) <= 0.05), out = [];
  for (let i = 1; i <= n; i++) { const q = pts[(k + i) % n]; if (dot(q.w, V) > 0.05) out.push(q.s); else if (out.length) break; }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-R - LEAN, -R - LEAN, 0], [R + LEAN, R + LEAN, 0], [R + LEAN, -R - LEAN, 0], [-R - LEAN, R + LEAN, 0], [0, 0, Z1 + 2 * R]], 200, 166);
  const P = proj(C);
  const o = P(0, 0, 0), cx = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)].map((q) => [q[0] - o[0], q[1] - o[1]]);
  let V = nrm(cross([cx[0][0], cx[1][0], cx[2][0]], [cx[0][1], cx[1][1], cx[2][1]])); if (V[2] < 0) V = V.map((x) => -x);
  const g = mk("g", {}, svg);
  const court = mk("path", { class: "nf lo" }, g), shadow = mk("path", { class: "dash nf" }, g);
  const mark = mk("path", { class: "nf lo" }, g);
  const ball = mk("path", { class: "sil hi" }, g), weave = mk("path", { class: "nf lo" }, g);
  const ring = (r, z = 0) => poly(ring3(P, [0, 0, z], [0, 0, 1], r, 48));
  court.setAttribute("d", ring(R + LEAN + 14));
  const h = spring(Z0), lx = spring(0), ly = spring(0);
  let last = "", tgt = null;

  function draw() {
    const key = h.x.toFixed(2) + lx.x.toFixed(2) + ly.x.toFixed(2);
    if (key === last) return;
    last = key;
    const c = [lx.x, ly.x, R + h.x], sp = h.x * 0.035;
    ball.setAttribute("d", poly(ring3(P, c, V, R, 64)));
    weave.setAttribute("d", AXES.map(([a, b, z]) => {
      const n = nrm([a * Math.cos(sp) - b * Math.sin(sp), a * Math.sin(sp) + b * Math.cos(sp), z]);
      return open(arc(P, c, n, R * 0.97, V));
    }).join(""));
    const s = lerp(1, 0.55, clamp(h.x / Z1, 0, 1));
    shadow.setAttribute("d", poly(ring3(P, [lx.x, ly.x, 0.2], [0, 0, 1], R * s, 40)));
    mark.setAttribute("d", poly(ring3(P, [0, 0, 0.2], [0, 0, 1], 3, 16)));
  }

  const B = register(stage, (dt) => { const m = [stepS(h, dt), stepS(lx, dt), stepS(ly, dt)].some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let t = 0;
    if (tgt) {
      const dd = Math.hypot(tgt[0], tgt[1]);
      t = clamp(1 - (dd - 10) / reach, 0, 1);
      const k = (LEAN * t) / Math.max(dd, 1);
      lx.t = tgt[0] * Math.min(k, 1); ly.t = tgt[1] * Math.min(k, 1);
    } else { lx.t = 0; ly.t = 0; }
    h.t = lerp(Z0, Z1, t);
    read.textContent = tgt && t > 0 ? Math.round(h.t * 1.5) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { tgt = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { reach = 110 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "takraw",
  means: "A woven takraw ball over its shadow: it springs higher and leans toward the pointer the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[200, 253], [232, 238], [172, 214], null],
  mount,
});
