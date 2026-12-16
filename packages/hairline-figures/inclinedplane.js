/**
 * Inclined plane: a wooden ramp with a ball on its slope and three bells hung
 * from gallows over the ball's track. The pointer says where along the ramp
 * the ball should be: it rolls there on a spring, and each bell it passes
 * under swings aside as it goes. At rest the ball waits near the top, bright.
 * The slider is how quickly the ball follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (terrain's spring) along one track; the
 * hit is the track's fixed screen segment, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, W = 26, H = 44, R = 6, BX = [34, 64, 94], BL = 8, PY = -7;
const S0 = 8, S1 = 110, REST = 20;
const SL = (H - 2) / L, NX = SL / Math.hypot(1, SL), NZ = 1 / Math.hypot(1, SL);
const top = (u) => 2 + (H - 2) * (1 - u / L);
const centre = (s) => [s + R * NX, W / 2, top(s) + R * NZ];
const hang = (bx) => top(bx) + R * NZ + R + 1.5 + BL;
const PROF = [[1.4, 0], [2.8, -1.5], [3.4, -4], [4, -6.5], [5, -8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, PY, 0], [L, W, 0], [L, PY, 0], [0, W, 0], [0, W, H], [0, PY, H], [BX[0], PY, hang(BX[0]) + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the gallows posts stand behind the ramp, so the ramp covers their feet
  mk("path", { class: "nf sil", d: BX.map((bx) => seg(P(bx, PY, 0), P(bx, PY, hang(bx) + 3))).join("") }, g);
  const [ring, inner] = rings(0, 0, L, W, 3, 1.4);
  const slope = (rg) => rg.map((q) => P(q.u, q.v, top(q.u)));
  put(solid(g), { sil: poly(hull(ringAt(P, ring, 0).concat(slope(ring)))), crease: open(slope(run(inner, front))) });
  // arms and strings over the track, then the bells, far to near
  mk("path", { class: "nf sil", d: BX.map((bx) => seg(P(bx, PY, hang(bx) + 3), P(bx, W / 2, hang(bx) + 3)) + seg(P(bx, W / 2, hang(bx) + 3), P(bx, W / 2, hang(bx)))).join("") }, g);
  const bells = BX.map((bx) => ({ bx, el: mk("path", { class: "sil" }, g) }));
  const ballEl = mk("path", { class: "sil hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function bellPath(bx, a) {
    const hz = hang(bx), c = Math.cos(a), s = Math.sin(a), pts = [];
    for (const [r, dz] of PROF) for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2, lx = r * Math.cos(t), ly = r * Math.sin(t);
      pts.push(P(bx + lx * c - dz * s, W / 2 + ly, hz + lx * s + dz * c));
    }
    return poly(hull(pts));
  }
  function ballPath(cc) {
    const pts = [];
    for (let i = 0; i <= 8; i++) for (let j = 0; j < 16; j++) {
      const ph = (i / 8) * Math.PI, t = (j / 16) * Math.PI * 2;
      pts.push(P(cc[0] + R * Math.sin(ph) * Math.cos(t), cc[1] + R * Math.sin(ph) * Math.sin(t), cc[2] + R * Math.cos(ph)));
    }
    return poly(hull(pts));
  }
  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 1e-3) return;
    last = s;
    ballEl.setAttribute("d", ballPath(centre(s)));
    for (const b of bells) { const d = s + R * NX - b.bx; b.el.setAttribute("d", bellPath(b.bx, 0.5 * Math.exp(-((d / (1.3 * R)) ** 2)))); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const A = P(...centre(S0)), Z = P(...centre(S1)), dx = Z[0] - A[0], dy = Z[1] - A[1], len2 = dx * dx + dy * dy;
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const t = clamp(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / len2, 0, 1);
    const off = Math.abs((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / Math.sqrt(len2);
    if (off > 60) return aim(null);
    sp.t = S0 + t * (S1 - S0);
    read.textContent = Math.round(sp.t) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "inclinedplane",
  means: "A ball on an inclined plane: it rolls to the pointer along the ramp, and each bell it passes under swings aside.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 115], [201, 160], [255, 250], null],
  mount,
});
