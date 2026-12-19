/**
 * Offshore platform: two decks on a braced steel jacket standing in the sea,
 * with a tall derrick, a round helideck over the living quarters, a flare arm
 * off the back and a lattice crane on the near corner. The crane slews to face
 * the pointer, its load swinging round with it on the rope. At rest the boom
 * is turned out over the water, bright. The slider is how far the boom reaches.
 *
 * The pattern: one part turns to face the pointer (aim), clamped to its arc.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: boxes, drums, round bars and face lines, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1, R1 = R) => {
    const s = solid(to), foot = at(circ(R, 32), x, y), top = at(circ(R1, 32), x, y), b = Math.min(1, R1 * 0.3);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(at(circ(R1 - b, 32), x, y), front), z1)) });
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (pts) => open(pts.map((p) => P(...p)));
  return { P, front, path, box, at, drum, bar, line };
}

const S = 1.5, W = 120, CX = 90, CY = 90, CZ = 92, MID = 55, ARC = 105, REST = 118;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let reach = value;
  fit(C, [[0, W, 0], [W, 0, 0], [W, W, 0], [42, 42, 136]], 200, 164);
  const { P, path, box, drum, bar, line } = kit(C, S);
  const g = mk("g", {}, svg);
  box(g, 0, 0, W, W, 0, 6, 5);
  for (const [x, y] of [[8, 60], [52, 12], [58, 106], [104, 60], [16, 102], [62, 60]]) path(g, line([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [x + i * 2, y - i * 0.4 + 1.3 * Math.sin(i * 1.5), 6])));
  // the jacket: four legs, each side braced with a cross, the far sides first
  const leg = (x, y) => { path(g, poly([...Array(20)].map((_, i) => P(x + 9 * Math.cos(i * Math.PI / 10), y + 9 * Math.sin(i * Math.PI / 10), 6))), "nf lo"); drum(g, x, y, 5, 6, 48); };
  const brace = (a, b) => { for (const [p, q, z0, z1] of [[a, b, 12, 42], [b, a, 12, 42], [a, b, 27, 27]]) path(g, bar([[...p, z0], [...q, z1]], 1.2), ""); };
  const L = [[26, 26], [94, 26], [26, 94], [94, 94]];
  leg(...L[0]); brace(L[0], L[1]); brace(L[0], L[2]); leg(...L[1]); leg(...L[2]); brace(L[2], L[3]); brace(L[1], L[3]); leg(...L[3]);
  // the flare arm off the back, then the two decks with the plant between them
  path(g, bar([[16, 74, 60], [-16, 74, 82]], 1.6), "sil"); path(g, bar([[16, 74, 54], [-12, 74, 78]], 0.9), ""); drum(g, -17, 74, 3, 82, 88, 4);
  box(g, 14, 14, 106, 106, 48, 53, 2);
  box(g, 20, 20, 98, 98, 53, 68, 2);
  for (let i = 0; i < 5; i++) { const u = 27 + i * 14; path(g, line([[u, 98, 54], [u, 98, 64], [u + 8, 98, 64], [u + 8, 98, 54]]) + (i < 4 ? line([[98, u + 4, 58], [98, u + 12, 58], [98, u + 12, 63], [98, u + 4, 63], [98, u + 4, 58]]) : "")); }
  box(g, 14, 14, 106, 106, 68, 72, 2);
  // the derrick: four leaning legs, laced on the faces that show
  const DZ = 136, half = (z) => 14 - 10 * (z - 78) / (DZ - 78), corner = (u, v, z) => [42 + u * half(z), 42 + v * half(z), z];
  box(g, 25, 25, 59, 59, 72, 78, 1);
  path(g, bar([corner(-1, 1, 78), corner(1, 1, 78), corner(1, -1, 78), corner(-1, 1, DZ), corner(1, 1, DZ), corner(1, -1, DZ), corner(-1, -1, DZ)], 0.6), "sil");
  path(g, bar([corner(1, 1, 78), corner(1, 1, DZ)], 0.7), "");
  const zs = [78, 92, 104, 115, 125, DZ - 1];
  path(g, zs.map((z) => line([corner(-1, 1, z), corner(1, 1, z), corner(1, -1, z)])).join(""), "nf");
  for (let i = 0; i < 5; i++) for (const f of [-1, 1]) { const q = (s, z) => (f < 0 ? corner(s, 1, z) : corner(1, s, z)); path(g, line([q(-1, zs[i]), q(1, zs[i + 1])]) + line([q(1, zs[i]), q(-1, zs[i + 1])])); }
  box(g, 36, 36, 48, 48, DZ, DZ + 4, 1);
  // the quarters with the helideck over them
  box(g, 78, 16, 104, 46, 72, 86, 1.5);
  for (const z of [77, 82]) path(g, [20, 27, 34].map((y) => line([[104, y, z], [104, y + 4, z]])).join("") + [82, 89, 96].map((x) => line([[x, 46, z], [x + 4, 46, z]])).join(""));
  const pad = (r, z) => Array.from({ length: 33 }, (_, i) => [96 + r * Math.cos(i * Math.PI / 16), 26 + r * Math.sin(i * Math.PI / 16), z]);
  drum(g, 96, 26, 14, 86, 90, 24); drum(g, 96, 26, 25, 90, 92.5);
  path(g, line(pad(14, 92.5)), "nf"); path(g, line(pad(10.5, 92.5)));
  // tanks and pipes on the open side of the top deck
  for (const y of [72, 88]) { path(g, bar([[26, y, 78], [56, y, 78]], 5), "sil"); path(g, line([[34, y, 83.2], [34, y + 4, 81], [34, y + 5, 77]]) + line([[48, y, 83.2], [48, y + 4, 81], [48, y + 5, 77]])); }
  // the crane on its pillar
  drum(g, CX, CY, 8, 72, 76); drum(g, CX, CY, 5, 76, 88); drum(g, CX, CY, 8, 88, 91);
  const load = solid(g), rope = path(g, "", "nf"), away = mk("g", {}, g), house = solid(g), mast = path(g, "", "sil"), toward = mk("g", {}, g);
  const stay = path(toward, "", "nf"), boom = path(toward, "", "sil hi"), lace = path(toward, "", "nf lo");
  const sp = spring(REST), rp = spring(reach);
  let la = NaN, lr = NaN;
  function draw(deg, len) {
    if (deg === la && len === lr) return;
    la = deg; lr = len;
    const a = rad(deg), c = Math.cos(a), s = Math.sin(a), w = (u, v, z) => [CX + u * c - v * s, CY + u * s + v * c, z];
    const tip = CZ + 24, at4 = (t, v, k) => w(4 + (len - 4) * t, v * (3.4 - 2 * t), CZ + 4 + (tip - CZ - 4) * t + k * 2.6 * (1 - 0.6 * t));
    boom.setAttribute("d", bar([at4(0, -1, 0), at4(0, 1, 0), at4(0, 0, 2), at4(1, -1, 0), at4(1, 1, 0), at4(1, 0, 2)], 0.9));
    const n = 12; let d = "";
    d += line(Array.from({ length: n + 1 }, (_, i) => at4(0.03 + 0.94 * i / n, c - s > 0 ? 1 : -1, i % 2 ? 2 : 0)));
    lace.setAttribute("d", d);
    stay.setAttribute("d", line([w(-5, 0, CZ + 22), at4(0.97, 0, 2)]) + line([w(-5, 0, CZ + 22), at4(0.55, 0, 2)]));
    mast.setAttribute("d", bar([w(-3, 0, CZ + 8), w(-5, 0, CZ + 22)], 1.4));
    const turn = (ring) => ring.map((o) => ({ u: CX + o.u * c - o.v * s, v: CY + o.u * s + o.v * c, nu: o.nu * c - o.nv * s, nv: o.nu * s + o.nv * c }));
    const [o, i] = rings(-11, -6, 5, 6, 1, 1);
    put(house, prism(P, facing(C), turn(o), turn(i), 91, 102));
    const [x, y] = w(len, 0, 0), [lo, li] = rings(x - 8, y - 5.5, x + 8, y + 5.5, 0.8, 0.8);
    put(load, prism(P, facing(C), lo, li, tip - 38, tip - 28));
    rope.setAttribute("d", line([[x, y, tip], [x, y, tip - 20]]) + [[-7, -4], [7, -4], [-7, 4], [7, 4]].map(([u, v]) => line([[x, y, tip - 20], [x + u, y + v, tip - 28]])).join(""));
    (c + s < 0 ? away : toward).append(stay, boom, lace);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt), n = stepS(rp, dt); draw(sp.x, rp.x); return m || n; });
  bag.add(B.unregister);
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [x, y] = unproj(C, px, py, CZ), a = Math.atan2(y - CY, x - CX) * 180 / Math.PI;
    const off = ((a - MID + 540) % 360) - 180;
    sp.t = MID + clamp(off, -ARC, ARC);
    read.textContent = Math.round(sp.t - MID + ARC) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  leave();
  return { set: (v) => { reach = v; rp.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "offshorerig",
  means: "An offshore platform: the deck crane slews round to face the pointer, swinging its load out over the sea.",
  rules: [3, 4, 6, 8],
  range: [44, 58, 64],
  tour: [[310, 150], [230, 250], [110, 200], null],
  mount,
});
