/**
 * Numbering machine: a hand stamp with a frame of two posts on feet and a
 * bridge across their tops, a plunger rod through the bridge under a round
 * knob with a coil spring, and a housing that carries a row of number wheels
 * in windows on its face. The pointer's height over the stamp sets how far
 * it is pressed: the knob, rod and housing go down on a spring, and the
 * wheels turn as it goes. At rest it is pressed a little; the knob is bright.
 * The slider is how many counts one full press advances.
 *
 * The pattern: one continuous depth (spring), read from the pointer's
 * height against the knob's rest position on screen.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, flatDot, hull, open, place, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const UP = 18, DN = 1, HH = 22, ROD = 34, KH = 6, BR = 46, WX = [12, 17, 22, 27], D0 = 0.15, BASE = 40;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let per = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-2, 3, 0], [42, 21, 0], [42, 3, 0], [-2, 21, 0], [20, 12, UP + HH + ROD + KH + 1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  box(solid(g), -2, 5, 7, 19, 2, 0.8, 0, 3);
  box(solid(g), 1, 9, 5, 15, 1.4, 0.6, 3, BR);
  const housing = solid(g), wins = mk("path", { class: "nf lo" }, housing.g);
  const dots = WX.map(() => flatDot(housing.g, C, 0.9, "dot off"));
  box(solid(g), 33, 5, 42, 19, 2, 0.8, 0, 3);
  box(solid(g), 35, 9, 39, 15, 1.4, 0.6, 3, BR);
  const rod = solid(g);
  box(solid(g), -1, 7, 41, 17, 3, 1, BR, BR + 6);
  const coil = mk("path", { class: "nf lo" }, g), knob = solid(g);
  knob.sil.classList.add("hi");

  const win = (x, z) => fillet([[x - 1.8, z], [x + 1.8, z], [x + 1.8, z + 8], [x - 1.8, z + 8]], [0.8, 0.8, 0.8, 0.8], 3).map(([u, w]) => P(u, 21, w));
  const sp = spring(D0);
  let last = NaN, lastPer = NaN;
  function draw(d) {
    if (d === last && per === lastPer) return;
    last = d; lastPer = per;
    const hz = UP + (DN - UP) * d, top = hz + HH + ROD;
    box(housing, 7, 3, 33, 21, 3, 1, hz, hz + HH);
    wins.setAttribute("d", WX.map((x) => poly(win(x, hz + 7))).join(""));
    const turn = d * per;
    WX.forEach((x, k) => { const a = ((BASE + turn) / Math.pow(10, WX.length - 1 - k)) * (Math.PI / 5); place(dots[k], P(x, 21, hz + 11 + 2.6 * Math.cos(a))); });
    box(rod, 18.4, 10.4, 21.6, 13.6, 1.2, 0.5, hz + HH, top);
    const c = [];
    for (let t = 0; t <= 6 * 24; t++) { const a = (t / 24) * Math.PI * 2; c.push(P(20 + 3.6 * Math.cos(a), 12 + 3.6 * Math.sin(a), BR + 6 + (top - BR - 6) * (t / 144))); }
    coil.setAttribute("d", open(c));
    knob.sil.setAttribute("d", poly(hull(ringAt(P, disc(20, 12, 8), top).concat(ringAt(P, disc(20, 12, 7), top + KH)))));
    knob.cr.setAttribute("d", poly(ringAt(P, disc(20, 12, 6.2), top + KH)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height against the knob's rest travel on screen, never the moving knob
  const k0 = P(20, 12, UP + HH + ROD + KH), k1 = P(20, 12, DN + HH + ROD + KH), foot = P(20, 12, 0);
  function hit([sx, sy]) {
    if (Math.abs(sx - k0[0]) > 70 || sy < k0[1] - 30 || sy > foot[1] + 30) return -1;
    return clamp((sy - k0[1]) / (k1[1] - k0[1]), 0, 1);
  }
  function setAt(d) {
    sp.t = d < 0 ? D0 : d;
    read.textContent = d < 0 ? "rest" : "no " + String(Math.round(BASE + d * per)).padStart(3, "0");
    B.wake();
  }
  setAt(-1);
  bag.add(pointer(stage, { move: (p) => setAt(hit(p)), leave: () => setAt(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { per = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "numberingmachine",
  means: "A numbering stamp: the pointer's height presses the plunger down, and the number wheels turn as the housing descends.",
  rules: [1, 3, 5, 8],
  range: [1, 3, 9],
  tour: [[200, 64], [200, 120], [200, 210], null],
  mount,
});
