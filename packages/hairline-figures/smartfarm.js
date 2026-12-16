/**
 * Smart farm: a field of crop strips on one slab, a water tank on legs at its
 * corner, sensor posts down its side and a drone flying over. The pointer is
 * where the drone should be: it sweeps there along the rows, its beam cone on
 * the ground, and the crops under it stand up, less with distance. At rest
 * the drone, bright, hovers over the second strip with a low swell under it.
 * The slider is how tall the crops stand.
 *
 * The pattern: a field answering a point (a falloff round two springs); the
 * hit is on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 36, X1 = 146, Y0 = 6, SW = 17.5, H = 46, REST = [112, 34];
// what grows on each strip: b cabbages, w wheat, f bare furrows
const ROWS = ["w", "b", "f", "w", "b", "f"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[0, 0, 0], [152, 114, -6], [152, 0, -6], [0, 114, -6], [30, 8, 66]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const set = (s, x0, y0, z0, x1, y1, z1, r = 1.6, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const at = (r, x, y, n = 32) => circ(r, n).map((p) => ({ ...p, u: p.u + x, v: p.v + y }));
  const flat = (r, x, y, z, n) => at(r, x, y, n).map((q) => P(q.u, q.v, z));
  set(solid(g), 0, 0, -6, 152, 114, 0, 5, 1.6);

  // the tank at the back corner: legs, drum, domed lid, hoops, and its pipe to the field
  mk("path", { class: "nf", d: seg(P(17, 30, 1), P(17, 102, 1)) + ROWS.map((_, r) => seg(P(17, Y0 + SW * (r + 0.5), 1), P(X0, Y0 + SW * (r + 0.5), 1))).slice(2).join("") }, g);
  for (const [x, y] of [[9, 9], [27, 9], [9, 27], [27, 27]]) set(solid(g), x - 1.4, y - 1.4, 0, x + 1.4, y + 1.4, 18, 0.7, 0.4);
  mk("path", { class: "nf lo", d: seg(P(9, 28, 3), P(27, 28, 15)) + seg(P(9, 28, 15), P(27, 28, 3)) }, g);
  put(solid(g), prism(P, front, at(14, 18, 18, 48), null, 18, 46));
  mk("path", { class: "nf lo", d: [26, 36].map((z) => "M" + at(14, 18, 18, 48).filter(front).map((q) => P(q.u, q.v, z).join(" ")).join("L")).join("") }, g);
  mk("path", { class: "sil", d: poly(hull(flat(14.8, 18, 18, 46, 48).concat(flat(9, 18, 18, 52), flat(2.4, 18, 18, 55)))) }, g);
  mk("path", { class: "nf lo", d: poly(flat(9, 18, 18, 52)) }, g);

  // the strips and what stands on them
  const plants = [];
  ROWS.forEach((k, r) => {
    const y = Y0 + r * SW, c = y + SW / 2 - 1.2;
    set(solid(g), X0, y, 0, X1, y + SW - 2.4, 3, 3, 1.4);
    if (k === "f") { mk("path", { class: "nf lo", d: [4, 7.5, 11].map((v) => seg(P(X0 + 4, y + v, 3), P(X1 - 4, y + v, 3))).join("") }, g); return; }
    for (let x = X0 + 9; x < X1 - 4; x += k === "w" ? 10.2 : 15.3) plants.push({ k, x, y: c, a: mk("path", {}, g), b: mk("path", { class: "nf lo" }, g), last: NaN });
    // a sensor post at the head of each planted strip
    if (r) { set(solid(g), 25, c - 3, 0, 31, c + 3, 2, 1.2, 0.7); set(solid(g), 27, c - 1, 2, 29, c + 1, 22, 0.6, 0.3); mk("path", { class: "sil", d: poly([[22, -6, 28], [34, -6, 21], [34, 6, 21], [22, 6, 28]].map(([x, v, z]) => P(x, c + v, z))) }, g); mk("path", { class: "nf lo", d: seg(P(28, c - 6, 24.5), P(28, c + 6, 24.5)) + seg(P(22, c, 28), P(34, c, 21)) }, g); }
  });
  function grow(p, h) {
    if (p.k === "w") {
      p.a.setAttribute("d", poly(hull(flat(1.4, p.x, p.y, 3, 10).concat(flat(3, p.x, p.y, 3 + h * 0.6, 14), flat(0.7, p.x, p.y, 4 + h * 1.15, 8)))));
      p.b.setAttribute("d", seg(P(p.x, p.y, 3 + h * 0.3), P(p.x, p.y, 2 + h)));
    } else {
      p.a.setAttribute("d", poly(hull(flat(4, p.x, p.y, 3, 32).concat(flat(5.6, p.x, p.y, 3 + h * 0.4, 32), flat(2.6, p.x, p.y, 3 + h * 0.85, 24)))));
      p.b.setAttribute("d", poly(flat(2.6, p.x, p.y, 3 + h * 0.8, 14)));
    }
  }

  // the drone over everything: beam, skids, arms, rotors, body
  const beam = mk("path", { class: "nf dash" }, g), skids = mk("path", { class: "nf hi" }, g), arms = mk("path", { class: "nf hi" }, g);
  const rot = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map((s) => ({ s, el: null })), mkR = (i) => { rot[i].el = mk("path", { class: "sil hi" }, g); };
  mkR(0);
  const body = solid(g); body.sil.classList.add("hi");
  const eye = mk("path", { class: "nf lo" }, g);
  mkR(1); mkR(2); mkR(3);

  const sx = spring(REST[0]), sy = spring(REST[1]), sa = spring(5);
  let last = "";
  function draw() {
    const x = sx.x, y = sy.x, key = [x, y, sa.x].map((n) => n.toFixed(2)).join();
    if (key === last) return;
    last = key;
    for (const p of plants) {
      const d2 = ((p.x - x) / 34) ** 2 + ((p.y - y) / 24) ** 2, h = (p.k === "w" ? 9 : 7) + sa.x * Math.exp(-d2) * (p.k === "w" ? 1 : 0.55);
      if (Math.abs(h - p.last) > 0.02 || p.last !== p.last) { p.last = h; grow(p, h); }
    }
    const A = 13;
    beam.setAttribute("d", poly(flat(15, x, y, 3)) + [-1, 1].map((k) => seg(P(x + k * 2, y - k * 2, H), P(x + k * 10.6, y - k * 10.6, 3))).join(""));
    skids.setAttribute("d", [-6, 6].map((v) => seg(P(x - 9, y + v, H - 7), P(x + 9, y + v, H - 7)) + seg(P(x - 4, y + v * 0.7, H), P(x - 4, y + v, H - 7)) + seg(P(x + 4, y + v * 0.7, H), P(x + 4, y + v, H - 7))).join(""));
    arms.setAttribute("d", rot.map(({ s }) => seg(P(x, y, H + 3), P(x + s[0] * A, y + s[1] * A, H + 4))).join(""));
    for (const { s, el } of rot) el.setAttribute("d", poly(hull(flat(8, x + s[0] * A, y + s[1] * A, H + 5).concat(flat(8, x + s[0] * A, y + s[1] * A, H + 6.4)))));
    set(body, x - 7, y - 7, H, x + 7, y + 7, H + 7, 3, 1.4);
    eye.setAttribute("d", poly(flat(2.4, x, y, H + 7, 14)));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(sa, dt); draw(); return a || b || c; });
  bag.add(B.unregister);
  let over = false;
  function leave() { over = false; sx.t = REST[0]; sy.t = REST[1]; sa.t = 5; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [x, y] = unproj(C, px, py, 3);
    if (x < -30 || x > 182 || y < -40 || y > 144) return leave();
    over = true;
    sx.t = clamp(x, 46, 136); sy.t = clamp(y, 14, 102); sa.t = amp;
    const r = clamp(Math.floor((sy.t - Y0) / SW), 0, 5);
    read.textContent = (r * 0.8 + ((sx.t - X0) / (X1 - X0)) * 0.8).toFixed(1) + " ha";
    B.wake();
  }
  draw(); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; if (over) { sa.t = v; B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "smartfarm",
  means: "A smart farm: the drone sweeps the crop rows to the pointer, and the plants under its beam stand up, less with distance.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 22],
  tour: [[150, 200], [230, 240], [290, 190], null],
  mount,
});
