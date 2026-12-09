/**
 * Tyre inflator: a forecourt air tower, a rounded column on a plinth with a
 * round gauge on its side and the hose hung in a loop from a hook to its
 * chuck. The nearer the pointer comes to the gauge, the higher its needle
 * climbs, on a spring. At rest the needle sits low, bright.
 * The slider is how quickly the needle follows.
 *
 * The pattern: a continuous falloff with distance from a fixed screen point.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 11, ZC = 62, RD = 10, REST = 18, MAXP = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-16, -14, 0], [16, 30, 0], [16, -14, 0], [-16, 30, 0], [-11, -9, 86], [16, 0, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };

  box(-16, -14, 16, 14, 6, 1.6, 0, 4);
  box(-11, -9, X1, 9, 5, 1.2, 4, 86);
  // the gauge: a short drum standing out of the column's side, its face, ticks
  const at = (x, h, v) => P(x, -h, ZC + v);
  const circle = (x, r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return at(x, r * Math.cos(t), r * Math.sin(t)); });
  const bez = mk("path", { class: "sil" }, g);
  const hullOf = (a, b) => { const all = a.concat(b); all.sort((p, q) => p[0] - q[0] || p[1] - q[1]); return HL.hull(all); };
  bez.setAttribute("d", poly(hullOf(circle(X1, RD + 1), circle(X1 + 3.5, RD + 1))));
  mk("path", { class: "nf lo", d: poly(circle(X1 + 3.6, RD - 1)) }, g);
  let ticks = "";
  for (let i = 0; i <= 6; i++) { const t = rad(-135 + 45 * i); ticks += seg(at(X1 + 3.6, Math.sin(t) * (RD - 2), Math.cos(t) * (RD - 2)), at(X1 + 3.6, Math.sin(t) * (RD - 3.6), Math.cos(t) * (RD - 3.6))); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  // the hose: from the column's foot, up to the hook, then hanging in a loop to the chuck
  box(-6, 9, -2, 12, 1.2, 0.4, 48, 51);
  const hose = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; hose.push(P(-4 + 12 * t, 10.5 + 10 * Math.sin(Math.PI * t), 49 - 30 * Math.sin(Math.PI * t) - 8 * t)); }
  mk("path", { class: "nf", d: open(hose) }, g);
  box(5.5, 8.5, 10.5, 13, 1.6, 0.6, 33, 41);

  const psi = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(p) {
    if (p === last) return;
    last = p;
    const t = rad(-135 + 270 * clamp(p / MAXP, 0, 1));
    needle.setAttribute("d", seg(at(X1 + 3.8, -Math.sin(t) * 2, -Math.cos(t) * 2), at(X1 + 3.8, Math.sin(t) * (RD - 2.6), Math.cos(t) * (RD - 2.6))));
  }
  const B = register(stage, (dt) => { const m = stepS(psi, dt); draw(Math.round(psi.x * 10) / 10); return m; });
  bag.add(B.unregister);

  const [cx, cy] = at(X1 + 3.6, 0, 0);
  function set(p) { psi.t = p ?? REST; read.textContent = p == null ? "rest" : Math.round(p) + " psi"; B.wake(); }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(REST + (MAXP - 4 - REST) * clamp(1 - Math.hypot(sx - cx, sy - cy) / 170, 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  set(null);
  return { set: (v) => { psi.k = 100 * v; psi.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tyreinflator",
  means: "A forecourt tyre inflator: the gauge needle climbs as the pointer comes near it.",
  rules: [3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[117, 283], [180, 200], [248, 116], null],
  mount,
});
