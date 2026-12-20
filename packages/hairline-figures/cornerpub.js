/**
 * Corner pub: a Victorian pub on a street corner, with a round turret over
 * its curved double door, a lantern each side, tall arched bar windows, sash
 * windows above and a mansard roof with dormers and chimneys. A cellar hatch
 * lies in the pavement on each street. The pointer picks a hatch: its two
 * flaps swing back and the beer barrels rise out of the cellar; the other
 * opens a little, later. At rest one hatch is ajar with its barrels just
 * showing, bright. The slider is how long the far hatch waits.
 *
 * The pattern: one of two, picked by which side of the corner the pointer is.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, D = 74, Z1 = 31, Z2 = 58, TR = 15, TX = L - 5, TY = D - 5, BR = 8.4, BH = 25, FAV = 0, OPEN = 150;
const REST = [0.36, 0], SIDE = 0.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wait = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-6, -6, -4], [L + 40, -6, -4], [-6, D + 40, -4], [L + 40, D + 40, -4], [TX, TY, 108], [8, 8, 92]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const two = (a, i, z0, z1) => { const s = solid(to); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => two(...rings(x0, y0, x1, y1, r, b), z0, z1);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b = 0.9, n = 28) => two(disc(x, y, r, n), disc(x, y, Math.max(r - b, 0.2), n), z0, z1);
  const face = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);

  box(-6, -6, L + 40, D + 40, -4, 0, 9, 1.6);
  // both street fronts are the same wall seen along x or along y
  const wallX = (u, z, o = 0) => [u, D + o, z], wallY = (u, z, o = 0) => [L + o, u, z];
  box(0, 0, L, D, 0, Z1, 0.8);
  for (const at of [wallX, wallY]) {
    line([at(1, 5), at(56, 5)]);
    for (const u of [4, 30]) {
      const arch = (i) => [at(u + i, 7 + i), at(u + 20 - i, 7 + i)].concat(Array.from({ length: 11 }, (_, k) => at(u + 10 + (10 - i) * Math.cos(k * Math.PI / 10), 18 + (8 - i) * Math.sin(k * Math.PI / 10))));
      mk("path", { d: poly(arch(0).map((p) => P(...p))) }, g);
      mk("path", { class: "nf lo", d: poly(arch(1.5).map((p) => P(...p))) }, g);
      line([at(u + 10, 8.5), at(u + 10, 24.5)]); line([at(u + 1.5, 18), at(u + 18.5, 18)]);
    }
  }
  box(-2, -2, L + 2, D + 2, Z1 - 3, Z1 + 2, 1, 0.8);
  box(0, 0, L, D, Z1 + 2, Z2, 0.8);
  for (const at of [wallX, wallY]) for (const u of [5, 22, 39]) {
    face([at(u, 37), at(u + 10, 37), at(u + 10, 53), at(u, 53)]);
    line([at(u + 5, 37), at(u + 5, 53)]); line([at(u, 45), at(u + 10, 45)]);
    face([at(u - 1, 35.4, 1), at(u + 11, 35.4, 1), at(u + 11, 37, 1), at(u - 1, 37, 1)], "", 0.4);
  }
  box(-2.4, -2.4, L + 2.4, D + 2.4, Z2, Z2 + 4, 1, 0.9);
  // the mansard, its ribs and dormers, two chimney stacks
  const foot = rrect(0, 0, L, D, 1, 4), top = rrect(11, 11, L - 11, D - 11, 1, 4), RT = 78;
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, Z2 + 4).concat(ringAt(P, top, RT)))) }, g);
  mk("path", { d: poly(ringAt(P, top, RT)) }, g);
  for (const f of [(u, t) => [u, D - 11 * t, Z2 + 4 + 16 * t], (u, t) => [L - 11 * t, u, Z2 + 4 + 16 * t]]) {
    for (const t of [0.3, 0.55, 0.8]) line([f(1 + 11 * t, t), f(58, t)]);
  }
  for (const [x, y] of [[16, 14], [16, 44]]) {
    box(x, y, x + 10, y + 15, RT, 94, 0.7); box(x - 1.4, y - 1.4, x + 11.4, y + 16.4, 94, 97, 0.8);
    for (const v of [1.5, 8.5]) cyl(x + 5, y + v + 2.5, 2, 97, 102, 0.7, 16);
  }
  for (const [at, s] of [[(u, z, o) => [u, D - 3 - o, z], 0], [(u, z, o) => [L - 3 - o, u, z], 1]]) for (const u of [10, 33]) {
    const m = u + 6;
    face([at(u, 63, 0), at(u + 12, 63, 0), at(u + 12, 71, 0), at(m, 76.5, 0), at(u, 71, 0)]);
    face([at(u + 2.4, 64.5, 0), at(u + 9.6, 64.5, 0), at(u + 9.6, 71, 0), at(u + 2.4, 71, 0)], "", 0.5); line([at(m, 64.5, 0), at(m, 71, 0)]);
    if (s) face([at(m, 76.5, 0), at(u, 71, 0), at(u, 71, 6), at(m, 76.5, 9)]); else face([at(m, 76.5, 0), at(u + 12, 71, 0), at(u + 12, 71, 6), at(m, 76.5, 9)]);
  }

  // the turret on the corner: curved doors, windows that follow the wall, a cone
  const T = (deg, z, r = TR) => [TX + r * Math.cos(rad(deg)), TY + r * Math.sin(rad(deg)), z];
  const curve = (a, b, z, r = TR) => Array.from({ length: 13 }, (_, i) => T(a + (b - a) * i / 12, z, r));
  const pane = (a, b, z0, z1, cls = "") => mk("path", { class: cls, d: poly(curve(a, b, z0).concat(curve(b, a, z1)).map((p) => P(...p))) }, g);
  cyl(TX, TY, TR + 5, 0, 2, 1.2, 64);
  cyl(TX, TY, TR, 2, Z2 + 8, 0.8, 64);
  pane(8, 82, 2, 26); pane(13, 44.4, 2, 21, "sil"); pane(45.6, 77, 2, 21, "sil");
  for (const a of [18, 50]) { pane(a, a + 22, 9, 19); pane(a, a + 22, 3.6, 7); }
  line(curve(13, 77, 22.6));
  const ring = (z0, z1, o) => cyl(TX, TY, TR + o, z0, z1, 0.8, 64);
  ring(Z1 - 3, Z1 + 2, 2);
  for (const a of [-14, 31, 76]) { pane(a, a + 28, 37, 54); line([T(a + 14, 37), T(a + 14, 54)]); line(curve(a, a + 28, 45.5)); }
  ring(Z2 + 1, Z2 + 8, 2.4);
  const cone = disc(TX, TY, TR + 4, 64);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, cone, Z2 + 8).concat(ringAt(P, cone, Z2 + 9.4), [P(TX, TY, 102)]))) }, g);
  for (const a of [-20, 12, 45, 78, 110]) line([T(a, Z2 + 12, TR + 2.4), T(a, 99, 1.2)]);
  cyl(TX, TY, 0.7, 101, 108, 0.3, 10);
  // a lantern on a bracket each side of the door
  for (const a of [-14, 104]) {
    const [x, y] = T(a, 0, TR + 6), sq = (r) => rrect(x - r, y - r, x + r, y + r, 0.6, 3);
    line([T(a, 27), [x, y, 27]], "nf");
    mk("path", { class: "sil", d: poly(hull(ringAt(P, sq(1.7), 13).concat(ringAt(P, sq(3), 22)))) }, g);
    line([[x + 1.7, y + 1.7, 13], [x + 3, y + 3, 22]]);
    mk("path", { class: "sil", d: poly(hull(ringAt(P, sq(3.8), 22).concat([P(x, y, 27)]))) }, g);
  }

  // a cellar hatch on each pavement: the pit, two barrels, two flaps
  const hatches = [(u, v, z) => [u, D + v, z], (u, v, z) => [L + v, u, z]].map((at, k) => {
    const grp = to = mk("g", {}, g), U0 = 6, U1 = 44, V0 = 10, V1 = 32;
    face([at(U0 - 2, V0 - 2, 0), at(U1 + 2, V0 - 2, 0), at(U1 + 2, V1 + 2, 0), at(U0 - 2, V1 + 2, 0)]);
    face([at(U0, V0, 0), at(U1, V0, 0), at(U1, V1, 0), at(U0, V1, 0)], "sil");
    line([at(U0 + 6, V0 + 6, 0), at(U1, V0 + 6, 0)]);
    const flap = () => ({ el: mk("path", { class: "sil" }, grp), in: mk("path", { class: "nf lo" }, grp) });
    const far = flap();
    const casks = [15.5, 34.5].map((u) => ({ u, el: mk("path", { class: "sil" }, grp), hoop: mk("path", { class: "nf lo" }, grp), lid: mk("path", { class: "nf" }, grp) }));
    to = g;
    return { k, at, U0, U1, V0, V1, far, casks, near: flap(), t: tween(REST[k]), last: NaN };
  });
  function draw(h, t) {
    if (t === h.last) return;
    h.last = t;
    const a = rad(OPEN * t), w = (h.V1 - h.V0) / 2, rise = (BH + 2) * t;
    for (const [f, v, s] of [[h.far, h.V0, 1], [h.near, h.V1, -1]]) {
      const q = (u, r) => P(...h.at(h.U0 + (h.U1 - h.U0) * u, v + s * w * r * Math.cos(a), 0.2 + w * r * Math.sin(a)));
      f.el.setAttribute("d", poly(fillet([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [1, 1, 1, 1], 3)));
      f.in.setAttribute("d", poly([q(0.06, 0.16), q(0.94, 0.16), q(0.94, 0.84), q(0.06, 0.84)]) + seg(q(0.5, 0.16), q(0.5, 0.84)));
    }
    for (const c of h.casks) {
      const show = rise > 0.4;
      for (const n of ["el", "hoop", "lid"]) if (!show) c[n].setAttribute("d", "");
      if (!show) continue;
      const [x, y] = h.at(c.u, (h.V0 + h.V1) / 2, 0), rr = (z) => BR * (0.8 + 0.2 * Math.sin(Math.PI * (z - rise + BH) / BH)), lo = Math.max(0, rise - BH);
      const pts = [];
      for (let i = 0; i <= 8; i++) { const z = lo + (rise - lo) * i / 8; pts.push(...ringAt(P, disc(x, y, rr(z), 32), z)); }
      c.el.setAttribute("d", poly(hull(pts)));
      c.lid.setAttribute("d", poly(ringAt(P, disc(x, y, BR * 0.68, 32), rise)));
      c.hoop.setAttribute("d", [0.16, 0.34, 0.66, 0.84].map((f) => rise - BH + BH * f).filter((z) => z > 0.3).map((z) => open(Array.from({ length: 17 }, (_, i) => P(x + rr(z) * Math.cos(rad(-45 + i * 11.25)), y + rr(z) * Math.sin(rad(-45 + i * 11.25)), z)))).join(""));
    }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const h of hatches) { draw(h, tval(h.t, now)); if (!tdone(h.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const h of hatches) {
      const on = h.k === (a < 0 ? FAV : a);
      tset(h.t, a < 0 ? REST[h.k] : on ? 1 : SIDE, now, a < 0 || on ? 0 : wait);
      for (const p of [h.far, h.near, ...h.casks]) p.el.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : OPEN + "°";
    B.wake();
  }
  pick(-1);
  const mid = P(L, D, 0)[0];
  bag.add(pointer(stage, { move: ([sx]) => pick(sx < mid ? 0 : 1), leave: () => pick(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wait = v; }, destroy: bag.dispose };
}

hairline({
  name: "cornerpub",
  means: "A Victorian corner pub: the cellar hatch under the pointer swings open and its beer barrels rise to the pavement.",
  rules: [1, 2, 3, 5],
  range: [0, 120, 240],
  tour: [[288, 229], [112, 229], [250, 170], null],
  mount,
});
