/**
 * Snow cradle: a long cloth trough hung by four lines from a batten over a
 * stage floor. The pointer tips the cradle toward the side it stands on, on
 * a spring, and snow sifts from the lower lip to the floor: the steeper the
 * tip, the more flakes fall. At rest it hangs a little tipped, a few flakes
 * falling, its cloth the bright mark. The slider is the furthest tip.
 *
 * The pattern: one continuous value (terrain's spring) read off a fixed
 * plane at the cradle's pivot height, which never moves.
 */
const {
  Cam, clamp, fit, facing, flatDot, hull, place, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HC = 74, XL = 38, R = 14, NF = 40, REST = 10;
const FL = Array.from({ length: NF }, (_, i) => ({ x: -XL + 4 + ((i * 37) % 71) * ((2 * XL - 8) / 70), f: ((i * 53) % 97) / 97, j: ((i * 29) % 7) - 3 }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-52, -30, -3], [52, 30, -3], [52, -30, -3], [-52, 30, -3], [-44, 0, HC + 54], [44, 0, HC + 54]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-52, -30, 52, 30, 8, 2);
  put(solid(g), prism(P, front, fr, fi, -3, 0));
  const flakes = FL.map(() => flatDot(g, C, 1.5, "dot m"));
  const [tr, ti] = rings(-46, -3, 46, 3, 2, 1);
  put(solid(g), prism(P, front, tr, ti, HC + 48, HC + 54));
  const lines = mk("path", { class: "nf lo" }, g);
  const body = mk("path", { class: "sil hi" }, g), mouth = mk("path", { class: "nf lo" }, g);
  const tip = spring(REST);
  let last = NaN;

  function sect(a) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI, y = R * Math.cos(t), z = -R * 0.85 * Math.sin(t); return [y * c - z * s, y * s + z * c]; });
  }
  function draw() {
    const a = Math.round(tip.x * 10) / 10;
    if (a === last) return;
    last = a;
    const sc = sect(a), pts = [];
    for (const x of [-XL, XL]) for (const [y, z] of sc) pts.push(P(x, y, HC + z));
    body.setAttribute("d", poly(hull(pts)));
    const r0 = sc[0], r1 = sc[12];
    mouth.setAttribute("d", poly([P(-XL, r0[0], HC + r0[1]), P(XL, r0[0], HC + r0[1]), P(XL, r1[0], HC + r1[1]), P(-XL, r1[0], HC + r1[1])]));
    let d = "";
    for (const x of [-XL, XL]) for (const [y, z] of [r0, r1]) d += seg(P(x, y, HC + z), P(x * 1.08, 0, HC + 48));
    lines.setAttribute("d", d);
    const lip = r0[1] < r1[1] ? r0 : r1, n = Math.min(NF, Math.round((Math.abs(a) / 40) * NF));
    FL.forEach((q, i) => {
      flakes[i].setAttribute("display", i < n ? "inline" : "none");
      if (i < n) place(flakes[i], P(q.x, lip[0] + q.j * 0.6, (HC + lip[1] - 2) * (1 - q.f)));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(tip, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], HC); over = Math.abs(x) < XL + 20 && Math.abs(y) < 60; if (over) tip.t = clamp(-y * 1.6, -max, max); }
    if (!over) tip.t = REST;
    read.textContent = over ? Math.round(Math.abs(tip.t)) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "snowcradle",
  means: "A cloth snow cradle on lines from a batten: the pointer tips it, and snow sifts from its lower lip to the floor.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 50],
  tour: [[230, 122], [165, 175], [205, 140], null],
  mount,
});
