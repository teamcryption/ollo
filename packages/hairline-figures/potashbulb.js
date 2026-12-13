/**
 * Potash bulbs: Liebig's five-bulb absorption glass, three small bulbs low in
 * the middle and two large ones raised at the ends, joined by a bent tube,
 * with an inlet and an outlet rising from the ends; each bulb holds its level
 * of potash. The pointer's place along the glass is where the gas has got to:
 * a train of bubbles rolls through the bulbs toward it on a spring, and the
 * bulb it is passing is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous position (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, proj, open, run, unproj, spring, stepS,
  disposer, mk, pointer, place, register,
} = HL;

// along the screen's width: u across, w toward the viewer (the end bulbs stand back)
const Q = Math.SQRT1_2, UW = [[-46, -10, 26, 11], [-23, 2, 12, 8], [0, 6, 8, 8], [23, 2, 12, 8], [46, -10, 26, 11]];
const B = UW.map(([u, w, z, r]) => [(u + w) * Q, (w - u) * Q, z, r]);
const NB = 5, GAP = 0.2, REST = 1.3;

function cap(a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push([a[0] + c, a[1] + s], [b[0] + c, b[1] + s]); }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, B.map(([x, y, z, r]) => [x, y, z - r]).concat([[B[0][0] - 6, B[0][1] + 6, 52], [B[4][0], B[4][1], 52]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const lvl = (b) => b[2] - b[3] * 0.25;
  // the tube first, behind the glass: bulb to bulb, then the inlet and outlet
  let d = "";
  for (let i = 0; i < 4; i++) d += cap(P(B[i][0], B[i][1], lvl(B[i])), P(B[i + 1][0], B[i + 1][1], lvl(B[i + 1])), 1.5 * C.S);
  const [ax, ay] = B[0], [bx, by] = B[4];
  d += cap(P(ax, ay, 34), P(ax, ay, 48), 1.6 * C.S) + cap(P(ax, ay, 48), P(ax - 6, ay + 6, 52), 1.6 * C.S);
  d += cap(P(bx, by, 34), P(bx, by, 50), 1.6 * C.S);
  mk("path", { class: "sil", d }, g);
  const bulbs = [];
  [0, 4, 1, 3, 2].forEach((k) => {
    const [x, y, z, r] = B[k];
    const c = P(x, y, z), rs = r * C.S;
    const sil = mk("path", { class: "sil", d: poly(Array.from({ length: 40 }, (_, i) => [c[0] + rs * Math.cos((i / 40) * Math.PI * 2), c[1] + rs * Math.sin((i / 40) * Math.PI * 2)])) }, g);
    const zl = z - r * 0.25, rl = Math.sqrt(r * r - (r * 0.25) ** 2);
    mk("path", { class: "nf lo", d: open(run(circ(rl, 32), front).map((q) => P(x + q.u, y + q.v, zl))) }, g);
    bulbs[k] = sil;
  });
  const dots = Array.from({ length: NB }, (_, i) => { const e = mk("ellipse", { class: "dot m" }, g); const r = (2.2 - i * 0.3) * C.S; e.setAttribute("rx", r); e.setAttribute("ry", r); return e; });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = NaN;

  function at(s) {
    const i = clamp(Math.floor(s), 0, 3), f = clamp(s - i, 0, 1), a = B[i], b = B[i + 1];
    return P(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(lvl(a), lvl(b), f) + 1.5);
  }
  function draw(s) {
    if (s === last) return;
    last = s;
    dots.forEach((e, i) => place(e, at(clamp(s - i * GAP, 0, 4))));
  }

  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(L.unregister);

  function retarget() {
    sp.t = over ?? REST;
    const k = Math.round(sp.t);
    bulbs.forEach((b, i) => b.classList.toggle("hi", i === k));
    read.textContent = over === null ? "rest" : Math.round(over * 12) + " ml";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      const u = (x - y) * Q, w = (x + y) * Q;
      over = Math.abs(u) > 62 || Math.abs(w) > 34 ? null : clamp((u + 46) / 23, 0, 4);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "potashbulb",
  means: "Potash bulbs: a train of gas bubbles rolls through the five glass bulbs toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 227], [200, 227], [300, 227], null],
  mount,
});
