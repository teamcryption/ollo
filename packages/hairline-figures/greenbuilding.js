/**
 * Green building: a tower of four stepped blocks, each set back from
 * the one below to leave a planted terrace round its two open sides. The
 * trees on the terraces grow under the pointer and fall off with distance
 * from it. At rest they stand uneven, young, one bright. The slider is how
 * far the growth spreads.
 *
 * The pattern: a field answering distance (terrain), each tree a spring,
 * measured from the trees' resting feet, which never move.
 */
const {
  Cam, clamp, circ, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TW = [88, 69, 50, 31], TH = 24, B0 = 102, R = 7.6;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the trees, terrace by terrace from the roof down, each terrace from its two far ends to the corner
const SPOTS = [[8, 22, 4], [22, 8, 4]];
for (let k = 3; k >= 1; k--) {
  const m = TW[k] + 9.5, n = k === 3 ? 2 : k === 2 ? 3 : 4, row = [];
  for (let i = 0; i < n; i++) { const a = 9 + (i * (m - 9)) / n; row.push([m, a, k], [a, m, k]); }
  row.push([m, m, k]);
  row.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  SPOTS.push(...row);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[-4, B0, -4], [B0, -4, -4], [B0, B0, -4], [15, 15, 4 * TH + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); };
  const fy = (y, x0, z0, x1, z1) => poly(rrect(x0, z0, x1, z1, 0.8, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1) => poly(rrect(y0, z0, y1, z1, 0.8, 3).map((q) => P(x, q.u, q.v)));
  box(-4, -4, B0, B0, -4, 0, 5, 1.6);
  TW.forEach((w, k) => {
    const z = k * TH;
    box(0, 0, w, w, z, z + TH, 4, 2);
    // tall windows along both open sides, a glazed door at the foot
    const n = 6 - k, st = (w - 8) / n;
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = 4 + i * st + 2, b = a + st - 4, door = k === 0 && i === 3;
      d += fy(w, a, door ? z + 0.5 : z + 7, b, z + TH - 5);
      d += fx(w, a, z + 7, b, z + TH - 5);
    }
    line(d);
  });
  line(poly([P(47, 88, 0), P(58, 88, 0), P(58, 98, 0), P(47, 98, 0)]));

  const trees = SPOTS.map(([x, y, k], i) => {
    const grp = mk("g", {}, g), rest = k === 4 ? 0.62 : 0.3 + 0.22 * (0.5 + 0.5 * Math.sin(i * 2.3));
    return { x, y, z: k * TH, rest, foot: P(x, y, k * TH), trunk: mk("path", { class: "" }, grp), crown: mk("path", { class: "sil" }, grp), vein: mk("path", { class: "nf lo" }, grp), s: spring(rest), last: NaN };
  });
  const FAV = 8;
  function draw(t) {
    if (t.s.x === t.last) return;
    t.last = t.s.x;
    const v = clamp(t.s.x, 0.15, 1.1), h = 2 + 8 * v, r = R * (0.25 + 0.75 * v), cz = t.z + h + r * 0.9;
    const lv = (f) => disc(t.x, t.y, 1).map((q) => P(q.u, q.v, f));
    t.trunk.setAttribute("d", poly(hull(lv(t.z).concat(lv(t.z + h + r)))));
    // the crown: an egg, narrower at its crown than at its skirt
    const pts = [];
    for (let j = -4; j <= 5; j++) { const a = (j / 5) * (Math.PI / 2), up = a > 0 ? 1.45 : 0.85; for (const q of disc(t.x, t.y, r * Math.cos(a), 18)) pts.push(P(q.u, q.v, cz + r * up * Math.sin(a))); }
    t.crown.setAttribute("d", poly(hull(pts)));
    t.vein.setAttribute("d", seg(P(t.x + 1, t.y + 1, cz - r * 0.3), P(t.x + 1, t.y + 1, cz + r * 0.8)));
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const t of trees) { if (stepS(t.s, dt)) moving = true; draw(t); }
    return moving;
  });
  bag.add(B.unregister);

  function move(p) {
    let near = -1, nd = Infinity, n = 0;
    if (p) trees.forEach((t, i) => { const d = Math.hypot(t.foot[0] - p[0], (t.foot[1] - 8 - p[1]) * 1.2); if (d < nd) { nd = d; near = i; } });
    if (nd > 95) near = -1;
    trees.forEach((t, i) => {
      const d = near < 0 ? 0 : Math.hypot(t.foot[0] - p[0], (t.foot[1] - 8 - p[1]) * 1.2);
      t.s.t = near < 0 ? t.rest : 0.22 + 0.78 * (1 - clamp((d - 25) / reach, 0, 1)) ** 1.3;
      if (t.s.t > 0.6) n++;
      t.crown.classList.toggle("hi", i === (near < 0 ? FAV : near));
    });
    read.textContent = near < 0 ? "rest" : n + " trees";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "greenbuilding",
  means: "A stepped tower with planted terraces: the trees under the pointer grow full, the others less the farther they stand.",
  rules: [1, 3, 5, 6],
  range: [70, 130, 220],
  tour: [[200, 234], [277, 198], [123, 198], null],
  mount,
});
