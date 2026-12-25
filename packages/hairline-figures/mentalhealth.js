/**
 * Counselling room: an open-top corner on one slab, a tall window with a
 * roller blind in the back wall, a framed picture on the side wall, two
 * armchairs facing each other across a round side table, and a potted plant
 * in the corner. The pointer's place across the floor sets the blind: the
 * nearer the window end, the higher it rolls up. At rest the blind is half
 * down, its bar bright. The slider is how far the blind may lift.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 120, RD = 96, T = 6, WH = 64, WX0 = 44, WX1 = 86, WZ0 = 16, WZ1 = 60, ZREST = 34;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [RW, RD, 0], [RW, 0, 0], [0, RD, 0], [0, 0, WH + T], [RW, 0, WH + T], [0, RD, WH + T]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (parent, x, y, r, z0, z1) => { const s = solid(parent); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - 1), z0, z1)); return s; };

  box(g, 0, 0, RW, RD, 0, T, 4, 1.6);
  const wb = box(g, 0, 0, RW, T, T, WH + T, 2, 1);
  const ws = box(g, 0, 0, T, RD, T, WH + T, 2, 1);
  // the window on the back wall: frame, sill and one mullion
  const wf = (x, z) => P(x, T, z);
  mk("path", { class: "nf lo", d: poly([wf(WX0, WZ0), wf(WX1, WZ0), wf(WX1, WZ1), wf(WX0, WZ1)]) + seg(wf((WX0 + WX1) / 2, WZ0), wf((WX0 + WX1) / 2, WZ1)) }, wb.g);
  box(g, WX0 - 3, T, WX1 + 3, T + 3, WZ0 - 2, WZ0, 1, 0.5);
  // a framed picture on the side wall
  const sf = (y, z) => P(T, y, z);
  mk("path", { class: "nf lo", d: poly([sf(30, 30), sf(62, 30), sf(62, 52), sf(30, 52)]) + poly([sf(34, 34), sf(58, 34), sf(58, 48), sf(34, 48)]) }, ws.g);
  // the blind: fabric down to a bright bar, with a roller box above
  const fabric = mk("path", { class: "nf" }, g), slats = mk("path", { class: "nf lo" }, g), bar = solid(g);
  box(g, WX0 - 2, T, WX1 + 2, T + 4, WZ1, WZ1 + 4, 1.6, 0.6);
  bar.sil.classList.add("hi");

  // the plant in the corner, then the chairs and table, far to near
  cyl(g, 18, 84, 7, T, T + 14);
  // three tall leaves fanning out of the pot, far to near
  for (const [dx, dy, h] of [[-5, -6, 40], [7, -2, 34], [-2, 6, 30]]) {
    const leaf = [];
    [[0, 1.6], [0.35, 3.6], [0.7, 3], [1, 0.6]].forEach(([t, r]) => leaf.push(...ringAt(P, disc(18 + dx * t, 84 + dy * t, r, 12), T + 14 + h * t)));
    mk("path", { class: "sil", d: poly(hull(leaf)) }, g);
  }
  const chair = (x0, dir) => {
    const bx = dir > 0 ? x0 : x0 + 22, back = [bx - (dir > 0 ? 0 : 0), 0];
    if (dir > 0) box(g, x0 - 4, 48, x0 + 2, 74, T + 10, T + 36, 3, 1);
    box(g, x0, 48, x0 + 22, 52, T + 10, T + 20, 2, 0.8);
    box(g, x0, 48, x0 + 22, 74, T, T + 14, 4, 1.2);
    box(g, x0, 70, x0 + 22, 74, T + 10, T + 20, 2, 0.8);
    if (dir < 0) box(g, x0 + 20, 48, x0 + 26, 74, T + 10, T + 36, 3, 1);
    return back;
  };
  chair(30, 1);
  cyl(g, 66, 50, 2, T, T + 16);
  cyl(g, 66, 50, 7, T + 16, T + 18);
  chair(78, -1);

  const zb = spring(ZREST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const y = T + 0.4;
    fabric.setAttribute("d", poly([P(WX0 - 1, y, WZ1), P(WX1 + 1, y, WZ1), P(WX1 + 1, y, z), P(WX0 - 1, y, z)]));
    let d = "";
    for (let s = WZ1 - 5; s > z + 2; s -= 5) d += seg(P(WX0, y, s), P(WX1, y, s));
    slats.setAttribute("d", d);
    const [o, i] = rings(WX0 - 2, T, WX1 + 2, T + 2.5, 1, 0.5);
    put(bar, prism(P, front, o, i, z - 1.6, z));
  }
  draw(ZREST);

  const B = register(stage, (dt) => { const m = stepS(zb, dt); draw(zb.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < 0 || x > RW || y < 0 || y > RD) return leave();
    const lift = clamp(1.15 - y / RD, 0, 1) * reach;
    zb.t = clamp(WZ0 + 3 + lift, WZ0 + 3, WZ1 - 3);
    read.textContent = Math.round((zb.t - WZ0) * 4) + " cm";
    B.wake();
  }
  function leave() { zb.t = ZREST; read.textContent = "rest"; B.wake(); }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mentalhealth",
  means: "A counselling room with two armchairs, a plant and a window: the blind rolls up as the pointer nears the window wall.",
  rules: [1, 3, 5, 8],
  range: [12, 40, 40],
  tour: [[242, 198], [190, 225], [215, 270], null],
  mount,
});
