/**
 * Home staging: a bare corner room with a window and a door, and a pallet at
 * its open side carrying a sofa, a floor lamp and a plant, with a rug rolled
 * up before the wall. The further back the pointer goes, the more is in
 * place: sofa first, then lamp and plant, and the rug rolls out. At rest all
 * waits on the pallet, the sofa bright. The slider is how far the pieces lag.
 *
 * The pattern: one continuous progress (a spring), read off the floor plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 112, Y1 = 104, WH = 62, W = 4, PZ = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-W, -W, WH], [X1, -W, 0], [X1, Y1, -5], [-W, Y1, 0], [-W, Y1, -5], [X1, Y1, 10]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (x, y, r, z) => ringAt(P, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  const cone = (par, x, y, r0, z0, r1, z1) => { mk("path", { class: "sil", d: poly(hull(ring(x, y, r0, z0).concat(ring(x, y, r1, z1)))) }, par); mk("path", { class: "nf lo", d: poly(ring(x, y, Math.max(0.4, r1 - 0.9), z1)) }, par); };
  const qy = (x0, x1, z0, z1, y = 0) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const qx = (y0, y1, z0, z1, x = 0) => poly([P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)]);

  // slab, two walls, window, door, boards
  box(g, -W, -W, X1, Y1, -5, 0, 2, 1.4);
  box(g, -W, -W, X1, 0, 0, WH, 0.8, 0.8);
  box(g, -W, 0, 0, Y1 - 4, 0, WH, 0.8, 0.8);
  mk("path", { class: "nf", d: qy(38, 78, 27, 52) + qx(48, 72, 0, 46) }, g);
  let d = qy(40, 76, 29, 50) + seg(P(58, 0, 29), P(58, 0, 50)) + qx(51, 69, 25, 42) + qx(51, 69, 5, 20) + seg(P(0, 1, 4), P(0, 47, 4)) + seg(P(1, 0, 4), P(X1 - 1, 0, 4));
  for (let y = 16; y < Y1 - 4; y += 16) d += seg(P(3, y, 0), P(X1 - 3, y, 0));
  mk("path", { class: "nf lo", d }, g);
  mk("path", { class: "nf", d: poly(circ(1.2, 12).map((q) => P(0, 66 + q.u, 22.5 + q.v))) }, g);

  // the rug: a sheet and the roll it comes off
  const rug = mk("path", {}, g), rugLine = mk("path", { class: "nf lo" }, g), roll = mk("path", { class: "sil" }, g), rollEnd = mk("path", { class: "nf lo" }, g);

  // the pallet: three bearers under boards
  for (const y of [68, 82, 96]) box(g, 12, y - 2, 96, y + 2, 0, 3, 0.6, 0.5);
  for (let k = 0; k < 6; k++) box(g, 11 + k * 14.6, 64, 23 + k * 14.6, 100, 3, PZ, 0.6, 0.6);

  // the furniture, each drawn where it belongs, at the back of the room
  const plant = mk("g", {}, g), sofa = mk("g", {}, g), lamp = mk("g", {}, g), SX = 29, SW = 52;
  const sf = [];
  for (const x of [SX + 3, SX + SW - 5]) sf.push(box(sofa, x, 22, x + 2, 24, 0, 3, 0.5, 0.4));
  sf.push(box(sofa, SX, 3, SX + SW, 10, 2, 22, 3, 1.2), box(sofa, SX, 4, SX + 8, 27, 2, 15, 3, 1.2), box(sofa, SX + 7, 8, SX + SW - 7, 26, 2, 8, 1.5, 0.8));
  for (const x of [SX + 8, SX + SW / 2 + 0.3]) sf.push(box(sofa, x, 9, x + SW / 2 - 8.3, 26.5, 8, 11.5, 2.4, 1));
  sf.push(box(sofa, SX + SW - 8, 4, SX + SW, 27, 2, 15, 3, 1.2));
  sf.forEach((s) => s.sil.classList.add("hi"));
  cone(lamp, 98, 14, 6.5, 0, 6.5, 1.6); cone(lamp, 98, 14, 0.8, 1.6, 0.8, 36); cone(lamp, 98, 14, 10, 33, 6, 47);
  cone(plant, 14, 14, 5.5, 0, 7.5, 13);
  const leaf = (a, len, up) => {
    const c = Math.cos(a), s = Math.sin(a), q = (t, w) => P(14 + c * len * t - s * w, 14 + s * len * t + c * w, 12 + up * Math.sin(t * 1.9) * 1.05);
    const L = [], R = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, w = 3.6 * Math.sin(Math.PI * t ** 0.8); L.push(q(t, w)); R.unshift(q(t, -w)); }
    mk("path", { d: poly(L.concat(R)) }, plant);
    mk("path", { class: "nf lo", d: seg(q(0.1, 0), q(0.5, 0)) + seg(q(0.5, 0), q(0.9, 0)) }, plant);
  };
  [[3.9, 13, 20], [5.2, 13, 22], [2.6, 14, 21], [0, 13, 25], [1.5, 13, 24], [0.75, 11, 15]].forEach((l) => leaf(...l));

  // where each one waits on the pallet, as a shift from its place
  const items = [{ el: sofa, dx: 0, dy: 64, n: 0 }, { el: lamp, dx: -9, dy: 60, n: 1 }, { el: plant, dx: 7, dy: 70, n: 2 }];
  const sp = spring(0);
  let last = "";
  function draw(v) {
    const k = v + "," + lag;
    if (k === last) return;
    last = k;
    for (const it of items) {
      const u = clamp((v * (1 + 2 * lag) - it.n * lag), 0, 1), e = u * u * (3 - 2 * u), m = 1 - e;
      const q = P(it.dx * m, it.dy * m, PZ * m + 6 * Math.sin(Math.PI * e));
      it.el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    }
    const y0 = 34, y = lerp(40, 61, v), r = lerp(4.2, 1, v);
    rug.setAttribute("d", poly(fillet([P(22, y0, 0.4), P(90, y0, 0.4), P(90, y, 0.4), P(22, y, 0.4)], [2, 2, 2, 2], 3)));
    rugLine.setAttribute("d", y - y0 > 7 ? poly([P(26, y0 + 3, 0.4), P(86, y0 + 3, 0.4), P(86, y - 3, 0.4), P(26, y - 3, 0.4)]) : "");
    const tip = (x, q) => circ(q, 20).map((s) => P(x, y + s.u, r + s.v));
    roll.setAttribute("d", poly(hull(tip(22, r).concat(tip(90, r)))));
    rollEnd.setAttribute("d", r > 1.6 ? poly(tip(90, r * 0.5)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 0), on = q && q[0] > -50 && q[1] > -50 && q[0] < X1 + 15 && q[1] < Y1 + 15;
    sp.t = on ? clamp((92 - q[1]) / 66, 0, 1) : 0;
    read.textContent = on ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lag = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "homestaging",
  means: "Home staging: as the pointer goes into the bare room, sofa, lamp and plant leave the pallet for their places.",
  rules: [1, 3, 5, 8],
  range: [0, 0.25, 0.6],
  tour: [[200, 220], [200, 180], [230, 160], null],
  mount,
});
