/**
 * Coating pan: a confectioner's copper pan, a round-bellied bowl tilted
 * toward us on a short shaft over its motor housing, sweets tumbling in its
 * mouth. The pointer spins the pan by how far across the machine it is: the
 * seams on its belly come round and the sweets roll over each other. At
 * rest the pan stands still with its mouth bright. The slider is the top
 * speed.
 *
 * The pattern: one continuous value; the pick is the pointer's x against the
 * housing's resting corners on screen, which never move.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 40, BH = 14, O = [20, 20, 27], L = 34, R = 22, TILT = 0.9, REST = 0.25, V = [0.612, 0.612, 0.5];
const A = [Math.sin(TILT), 0, Math.cos(TILT)];
const E1 = [0, -1, 0], E2 = [A[1] * E1[2] - A[2] * E1[1], A[2] * E1[0] - A[0] * E1[2], A[0] * E1[1] - A[1] * E1[0]];
const rad = (t) => R * Math.sin(Math.PI * (0.12 + 0.7 * t));
const dirAt = (f) => [0, 1, 2].map((i) => Math.cos(f) * E1[i] + Math.sin(f) * E2[i]);
const pt = (t, f, s = 1) => { const d = dirAt(f), r = rad(t) * s; return [0, 1, 2].map((i) => O[i] + A[i] * L * t + d[i] * r); };
const ring = (t, n = 28, s = 1) => { const out = []; for (let i = 0; i < n; i++) out.push(pt(t, (i / n) * Math.PI * 2, s)); return out; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.5);
  const body = [];
  for (let t = 0; t <= 1.001; t += 0.1) body.push(...ring(t));
  fit(C, [[0, 0, 0], [BW, BW, 0], [BW, 0, 0], [0, BW, 0], ...body], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // housing, shaft, the pan's belly, its seams, its mouth, the sweets inside
  block(0, 0, BW, BW, 6, 1.8, 0, BH);
  block(16, 16, 24, 24, 4, 1.2, BH, O[2] + 2);
  mk("path", { class: "sil", d: poly(hull(body.map((p) => P(...p)))) }, g);
  const seams = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "hi", d: poly(ring(1, 40).map((p) => P(...p))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(0.96, 40, 0.9).map((p) => P(...p))) }, g);
  const sweets = [];
  for (let k = 0; k < 6; k++) sweets.push(mk("ellipse", { class: "dot off", rx: 3, ry: 2.2 }, g));

  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const spin = clamp(sp.x, 0, 1) * Math.PI * 3;
    let d = "";
    for (let k = 0; k < 12; k++) {
      const f = spin + (k / 12) * Math.PI * 2, dd = dirAt(f);
      if (dd[0] * V[0] + dd[1] * V[1] + dd[2] * V[2] < 0.1) continue;
      const pts = [];
      for (let t = 0.08; t <= 0.9; t += 0.06) pts.push(P(...pt(t, f)));
      d += open(pts);
    }
    seams.setAttribute("d", d);
    sweets.forEach((el, k) => {
      const f = Math.PI / 2 + 0.75 * Math.sin(spin * 0.8 + k * 1.7) + (k - 2.5) * 0.25, s = 0.35 + 0.12 * (k % 3);
      const [sx, sy] = P(...pt(0.97, f + Math.PI * 0.0, s));
      el.setAttribute("cx", sx.toFixed(2));
      el.setAttribute("cy", sy.toFixed(2));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** How far across the machine the pointer is, against the housing's resting corners on screen. */
  const xL = P(0, BW, 0)[0], xR = P(BW, 0, 0)[0], yT = Math.min(...body.map((p) => P(...p)[1])) - 10, yB = P(BW, BW, 0)[1] + 10;
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round(over * top) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = sx > xL - 30 && sx < xR + 30 && sy > yT && sy < yB ? clamp((sx - xL) / (xR - xL), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { top = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "coatingpan",
  means: "A tilted copper coating pan on its motor: the pointer spins the pan, its seams come round and the sweets tumble inside.",
  rules: [1, 3, 5, 8],
  range: [20, 32, 40],
  tour: [[150, 200], [196, 92], [260, 200], null],
  mount,
});
