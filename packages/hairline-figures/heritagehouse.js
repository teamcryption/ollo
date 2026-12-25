/**
 * Heritage house: a listed Georgian townhouse, a pitched slate roof with a
 * chimney stack, a panelled door with a fanlight up two steps, and eight sash
 * window panels in three storeys behind a scaffold of poles, boards and a
 * brace. The pointer picks a window: that panel comes out onto the scaffold
 * to be replaced, its neighbours ease forward after it. At rest one panel is
 * out, bright, mid-restoration.
 *
 * The pattern: one of a grid on a face; the hit is the nearest panel's
 * resting centre on screen.
 */
const {
  Cam, fillet, fit, poly, prism, proj, facing, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 60, D = 28, ZE = 44, ZR = 58, M = D / 2, CX = [12, 30, 48], RZ = [4, 18, 31], WH = 10.5;
const CELLS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!(r === 0 && c === 1)) CELLS.push([c, r]);
const FAV = 4, OUT = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-6, -6, -3], [L + 6, D + 18, -3], [L + 6, -6, -3], [-6, D + 18, -3], [L / 2, M, ZR + 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const box = (par, ...a) => boxIn(solid(par), ...a);
  const face = (pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, g);
  const lines = (list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, g);

  box(g, -6, -6, L + 6, D + 18, -3, 0, 6, 1.6);
  box(g, 0, 0, L, D, 0, ZE, 0.8, 0.9);
  face([[L, 0, ZE], [L, D, ZE], [L, M, ZR]], "nf lo", 0.5);
  // window openings, string course, the door with its fanlight, the steps
  const op = [];
  for (const [c, r] of CELLS) op.push(poly([[CX[c] - 5.5, D, RZ[r]], [CX[c] + 5.5, D, RZ[r]], [CX[c] + 5.5, D, RZ[r] + WH], [CX[c] - 5.5, D, RZ[r] + WH]].map((p) => P(...p))));
  mk("path", { class: "nf lo", d: op.join("") + seg(P(0.5, D, 16), P(L - 0.5, D, 16)) }, g);
  face([[25, D, 4], [35, D, 4], [35, D, 13], [25, D, 13]], "", 0.4);
  const fan = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; fan.push(P(30 + 5 * Math.cos(a), D, 13 + 4 * Math.sin(a))); }
  mk("path", { class: "nf", d: poly(fan) }, g);
  lines([[[30, D, 4.5], [30, D, 12.5]], [[26.5, D, 8.5], [33.5, D, 8.5]]]);
  box(g, 22, D, 38, D + 6, 0, 2, 0.6, 0.6);
  box(g, 24, D, 36, D + 3, 2, 4, 0.6, 0.6);

  // the roof, its verge and the chimney stack
  const e = -2, f = L + 2, yo = D + 2, zo = ZE - 1.4;
  face([[e, M, ZR + 2], [e, yo, zo + 1.6], [e, yo, zo], [f, yo, zo], [f, M, ZR], [f, -2, zo], [f, -2, zo + 1.6], [f, M, ZR + 2]]);
  const sl = [];
  for (let x = e + 6; x < f - 2; x += 8) sl.push([[x, M, ZR + 1.8], [x, yo, zo + 1.8]]);
  lines([...sl, [[e, yo, zo + 1.6], [f, yo, zo + 1.6]], [[f, yo, zo + 1.6], [f, M, ZR + 2]]]);
  box(g, 44, 8, 52, 14, ZR - 4, ZR + 8, 0.6, 0.7);
  box(g, 43.4, 7.4, 52.6, 14.6, ZR + 8, ZR + 9.4, 0.6, 0.6);

  const panels = CELLS.map(([c, r], k) => {
    const par = mk("g", {}, g);
    return { k, c, r, s: solid(par), sash: mk("path", { class: "nf lo" }, par), tw: tween(0), last: NaN };
  });
  function draw(p, s) {
    if (s === p.last) return;
    p.last = s;
    const x0 = CX[p.c] - 5, x1 = CX[p.c] + 5, z0 = RZ[p.r] + 0.5, z1 = z0 + WH - 1, y = D + 1.4 + s, q = (x, z) => P(x, y, z);
    boxIn(p.s, x0, D + s, x1, y, z0, z1, 0.5, 0.5);
    const zm = (z0 + z1) / 2;
    p.sash.setAttribute("d", seg(q(x0 + 1, zm), q(x1 - 1, zm)) + seg(q(CX[p.c], z0 + 1), q(CX[p.c], z1 - 1)) + seg(q(x0 + 1, (z0 + zm) / 2), q(x1 - 1, (z0 + zm) / 2)) + seg(q(x0 + 1, (zm + z1) / 2), q(x1 - 1, (zm + z1) / 2)));
  }

  // the scaffold in front: boards, standards, ledgers and a brace
  const sg = mk("g", {}, g);
  for (const z of [16, 29.5]) box(sg, -3, D + 9, L + 3, D + 16, z - 1.2, z, 0.5, 0.5);
  for (const x of [-2, 20, 40, L + 2]) box(sg, x - 0.7, D + 15.5, x + 0.7, D + 16.9, 0, ZE + 2, 0.4, 0.3);
  mk("path", { class: "nf", d: [16, 29.5, ZE].map((z) => seg(P(-2, D + 16.2, z + 1), P(L + 2, D + 16.2, z + 1))).join("") + seg(P(20, D + 16.2, 1), P(40, D + 16.2, 29)) }, sg);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of panels) { draw(p, tval(p.tw, now)); if (!tdone(p.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 20;
    panels.forEach((p) => { const [px, py] = P(CX[p.c], D, RZ[p.r] + WH / 2), d = Math.hypot(sx - px, sy - py); if (d < bd) { bd = d; best = p.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = panels[a >= 0 ? a : act >= 0 ? act : FAV], c = a < 0 ? FAV : a, at = panels[c];
    act = a;
    panels.forEach((p) => {
      const d = Math.abs(p.c - at.c) + Math.abs(p.r - at.r);
      const s = a < 0 ? (p.k === c ? 6 : 0) : p.k === c ? OUT : d === 1 ? 5 : d === 2 ? 2.6 : 1;
      tset(p.tw, s, now, (Math.abs(p.c - from.c) + Math.abs(p.r - from.r)) * stag);
      p.s.sil.classList.toggle("hi", p.k === c);
    });
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / panels.length) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "heritagehouse",
  means: "A listed townhouse behind scaffold: the sash window under the pointer comes out to be replaced, its neighbours ease forward.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[157, 126], [216, 181], [216, 209], null],
  mount,
});
