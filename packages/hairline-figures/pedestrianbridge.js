/**
 * Footbridge: a slender arched footbridge over a canal, its flat deck hung
 * from two thin ribs, between two banks with trees and a moored narrowboat.
 * The deck turns on a drum on the left bank: it swings round toward the
 * pointer and opens the water. At rest it is closed, its near rib bright.
 * The slider is how far round it may swing.
 *
 * The pattern: a part following the pointer's bearing (spring on the angle).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 32, X1 = 78, XE = 110, YE = 92, ZB = 12, ZW = 4, PX = 23, PY = 22, L = 62, W = 6.5, ZD = 16, RISE = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 2.08, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [XE, 0, 0], [0, YE, 0], [XE, YE, 0], [0, 0, ZB + 24], [PX + 30, PY, ZD + RISE]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const tree = (x, y, h, r) => {
    mk("path", { d: seg(P(x, y, ZB), P(x, y, ZB + h)), class: "nf" }, g);
    const [cx, cy] = P(x, y, ZB + h + r * 0.5), pts = [];
    for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, q = r * S * (1 + 0.06 * Math.sin(5 * t + x)); pts.push([cx + q * Math.cos(t), cy + q * 1.08 * Math.sin(t)]); }
    mk("path", { d: poly(pts), class: "sil" }, g);
    mk("path", { d: seg([cx, cy + r * S * 1.02], [cx, cy - r * S * 0.1]) + seg([cx, cy + r * S * 0.5], [cx + r * S * 0.4, cy]), class: "nf lo" }, g);
  };
  box(0, 0, X0, YE, 3, 1.5, 0, ZB);
  box(X0, 0, X1, YE, 0.8, 0.4, 0, ZW);
  mk("path", { d: [[40, 14, 12], [64, 40, 14], [66, 78, 10], [38, 84, 9], [46, 36, 8]].map(([x, y, l]) => seg(P(x, y, ZW), P(x, y + l * 0.7, ZW))).join(""), class: "nf lo" }, g);
  box(X1, 0, XE, YE, 3, 1.5, 0, ZB);
  mk("path", { d: seg(P(25, 34, ZB), P(25, YE - 4, ZB)) + seg(P(86, 34, ZB), P(86, YE - 4, ZB)), class: "nf lo" }, g);

  // the narrowboat moored by the right bank
  const plan = (d) => fillet([[58 + d, 46 + d], [75 - d, 46 + d], [75 - d, 76], [66.5, 87 - d * 1.5], [58 + d, 76]], [2, 2, 6, 1.5, 6]);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  mk("path", { d: poly(hull(at(plan(2), ZW).concat(at(plan(0), ZW + 4)))), class: "sil" }, g);
  mk("path", { d: poly(at(plan(1.6), ZW + 4)), class: "nf lo" }, g);
  box(61, 49, 72, 73, 2, 1, ZW + 4, ZW + 8);

  tree(9, 12, 10, 8); tree(10, 46, 9, 7); tree(10, 76, 12, 8.5);
  const disc = (r) => circ(r, 40).map((q) => ({ ...q, u: q.u + PX, v: q.v + PY }));
  put(solid(g), prism(P, front, disc(8.5), disc(7.2), ZB, ZD - 2.4));
  box(X1 + 1.5, PY - 8, X1 + 9, PY + 8, 1, 0.8, ZB, ZD - 2.4);

  const bridge = mk("g", {}, g);
  const parts = [0, 1].map(() => { const q = mk("g", {}, bridge); return { q, hang: mk("path", { class: "nf lo" }, q), rib: mk("path", { class: "sil" }, q) }; });
  const deckG = mk("g", {}, bridge), deck = solid(deckG), planks = mk("path", { class: "nf lo" }, deckG);
  tree(101, 12, 11, 7.5); tree(102, 40, 9, 6.5); tree(103, 66, 10, 7);

  let last = NaN, order = "";
  function draw(a) {
    a = Math.round(a * 500) / 500;
    if (a === last) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a), Q = (u, v, z) => P(PX + u * c - v * s, PY + u * s + v * c, z);
    const rect = (d) => fillet([[-9 + d, -W - 1 + d], [L + 1 - d, -W - 1 + d], [L + 1 - d, W + 1 - d], [-9 + d, W + 1 - d]], [2, 2, 2, 2]);
    const top = rect(0).map(([u, v]) => Q(u, v, ZD));
    put(deck, { sil: poly(hull(top.concat(rect(0).map(([u, v]) => Q(u, v, ZD - 2.4))))), crease: poly(rect(1.3).map(([u, v]) => Q(u, v, ZD))) });
    let d = "";
    for (let u = 4; u < L; u += 6) d += seg(Q(u, -W + 1.5, ZD), Q(u, W - 1.5, ZD));
    planks.setAttribute("d", d);
    parts.forEach((p, k) => {
      const v = k ? W : -W, o = [], n = [];
      for (let i = 0; i <= 40; i++) { const t = i / 40, h = 4 * t * (1 - t); o.push(Q(lerp(-5, L - 1, t), v, ZD + RISE * h + 0.4)); n.push(Q(lerp(-2.4, L - 3.6, t), v, ZD + (RISE - 2) * h)); }
      p.rib.setAttribute("d", poly(o.concat(n.reverse())));
      let hg = "";
      for (let i = 1; i < 8; i++) { const t = i / 8; hg += seg(Q(lerp(-2.4, L - 3.6, t), v, ZD), Q(lerp(-2.4, L - 3.6, t), v, ZD + (RISE - 2) * 4 * t * (1 - t))); }
      p.hang.setAttribute("d", hg);
    });
    const key = c >= s ? "01" : "10";
    if (key !== order) { order = key; bridge.append(parts[+key[0]].q, deckG, parts[+key[1]].q); parts.forEach((p, k) => p.rib.classList.toggle("hi", k === +key[1])); }
  }

  const ang = spring(0);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZB);
    if (x < -24 || y < -24 || x > XE + 14 || y > YE + 14) return leave();
    const a = clamp(Math.atan2(y - PY, Math.max(x - PX, 1)), 0, rad(30 + 45 * reach));
    ang.t = a;
    read.textContent = Math.round((a * 180) / Math.PI) + "°";
    B.wake();
  }
  function leave() { ang.t = 0; read.textContent = "rest"; B.wake(); }
  draw(0); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pedestrianbridge",
  means: "A slender arched footbridge over a canal: the deck swings round on its bank toward the pointer and opens the water.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[150, 187], [213, 230], [57, 170], null],
  mount,
});
