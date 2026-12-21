/**
 * Bouquet wrapping: seven flowers laid in a fan on a sheet of wrapping paper
 * on the florist's bench, their stems crossing at the tie point. The pointer
 * picks a stem by its angle in the fan: every stem up to it gathers into the
 * bunch, staggered from the pointer, and the paper's two flaps fold in over
 * the stems as the bunch grows. At rest three stems are gathered and the
 * newest head is bright. The slider is the stagger.
 *
 * The pattern: one of many in a fan; the hit is the pointer's angle on a
 * fixed plane, read against the stems' spread angles, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, ringAt, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, TZ = 4, TX = 84, SPR = 40, GAT = 7, REST = 2;
const LEN = [50, 57, 47, 60, 52, 56, 46];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const ang = (i, g) => ((-SPR + (2 * SPR * i) / (N - 1)) * (1 - g) + (-GAT + (2 * GAT * i) / (N - 1)) * g) * Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[8, -46, 0], [112, 46, 0], [112, -46, 0], [8, 46, 0], [30, -40, 14], [30, 40, 14]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(8, -46, 112, 46, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, TZ));
  const farFlap = mk("path", {}, g), stems = mk("path", { class: "nf" }, g), nearFlap = mk("path", {}, g), band = mk("path", { class: "nf lo" }, g);
  const heads = [];
  for (let i = 0; i < N; i++) heads.push({ i, s: solid(g), petals: mk("path", { class: "nf lo" }, g), g: tween(i <= REST ? 1 : 0) });
  const fold = tween((REST + 1) / N);

  const tip = (i, gi) => { const a = ang(i, gi); return [TX - LEN[i] * Math.cos(a), LEN[i] * Math.sin(a)]; };
  let lastKey = "";
  function draw(gs, f) {
    const key = gs.join(",") + f;
    if (key === lastKey) return;
    lastKey = key;
    const zf = TZ + 0.4 + 15 * f, yf = 36 * (1 - 0.62 * f);
    const flap = (s) => poly(fillet([P(106, 0, TZ + 0.4), P(58, s * yf, zf), P(42, s * yf * 0.55, zf * 0.8 + 0.8), P(44, 0, TZ + 0.4)], [2, 4, 4, 2]));
    farFlap.setAttribute("d", flap(-1));
    nearFlap.setAttribute("d", flap(1));
    let d = "";
    for (let i = 0; i < N; i++) {
      const a = ang(i, gs[i]), [hx, hy] = tip(i, gs[i]);
      d += open([P(TX + 14 * Math.cos(a), -14 * Math.sin(a), TZ + 1), P(hx, hy, TZ + 2)]);
    }
    stems.setAttribute("d", d);
    band.setAttribute("d", f > 0.3 ? open([P(TX - 2, -6 - 6 * (1 - f), TZ + 3), P(TX - 2, 6 + 6 * (1 - f), TZ + 3)]) : "");
    const order = heads.map((h) => ({ h, p: tip(h.i, gs[h.i]) })).sort((p, q) => p.p[0] + p.p[1] - (q.p[0] + q.p[1]));
    for (const { h, p: [hx, hy] } of order) {
      put(h.s, prism(P, front, disc(hx, hy, 8), disc(hx, hy, 6.6), TZ + 2, TZ + 5));
      const pet = [];
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, r = k % 2 ? 2.6 : 6.8; pet.push([hx + r * Math.cos(a), hy + r * Math.sin(a), TZ + 5]); }
      h.petals.setAttribute("d", poly(fillet(pet.map((q) => P(...q)), new Array(12).fill(1.2), 2)));
      g.appendChild(h.s.g); g.appendChild(h.petals);
    }
  }
  const B = register(stage, (_dt, now) => {
    const gs = heads.map((h) => tval(h.g, now));
    draw(gs, tval(fold, now));
    return heads.some((h) => !tdone(h.g, now)) || !tdone(fold, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ + 4), dx = TX - x, r = Math.hypot(dx, y);
    if (r < 12 || r > 72 || dx < 0) return -1;
    return clamp(Math.round(((Math.atan2(y, dx) * 180) / Math.PI + SPR) / ((2 * SPR) / (N - 1))), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, upto = a < 0 ? REST : a;
    act = a;
    heads.forEach((h) => { tset(h.g, h.i <= upto ? 1 : 0, now, from < 0 ? 0 : Math.abs(h.i - from) * stag); h.s.sil.classList.toggle("hi", h.i === upto); });
    tset(fold, (upto + 1) / N, now, 0);
    read.textContent = a < 0 ? "rest" : upto + 1 + " stems";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bouquetwrap",
  means: "Flowers fanned on wrapping paper: stems up to the pointer gather into the bunch and the paper flaps fold in round them.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 110], [120, 140], [97, 161], null],
  mount,
});
