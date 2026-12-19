/**
 * Liquid handling robot: a lab deck walled at its back and left, three well
 * plates in a row on it, and a gantry: a rail along the back wall, a beam
 * reaching forward from it, and a pipette head riding the beam with one
 * tip. The pointer picks a well on a plate; the beam and head travel to it
 * and the tip lowers into the well. At rest the head waits over the middle
 * plate and one well is marked. The slider is how deep the tip goes.
 *
 * The pattern: a pick on a grid (the plates' top plane, which never moves),
 * answered by a part travelling to it on the discrete clock.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 132, D = 84, DZ = 10, PZ = 15, WH = 74, PX = [12, 50, 88], PY = 24, PW = 32, PD = 24;
const REST = [1, 1, 2], HB = 52, TIP = 22, DROP = 12;
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};
const well = (k, i, j) => [PX[k] + 3.5 + 5 * i, PY + 4.5 + 5 * j];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, -6, 0], [W, -6, 0], [W, D, 0], [0, D, 0], [0, -6, WH + 10], [W, -6, WH + 10], [0, D, WH + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), box(P, front, 0, -6, W, D, 0, DZ, 4, 1.6));
  put(solid(g), box(P, front, 2, -6, W - 2, -2, DZ, WH, 1.5, 0.8));
  put(solid(g), box(P, front, 0, -6, 4, D - 2, DZ, WH, 1.5, 0.8));
  mk("path", { d: poly([P(4, 6, DZ + 8), P(4, D - 10, DZ + 8), P(4, D - 10, WH - 8), P(4, 6, WH - 8)]), class: "nf lo" }, g);
  put(solid(g), box(P, front, 4, -2, W - 2, 4, WH - 8, WH - 2, 1.5, 0.8));
  for (let k = 0; k < 3; k++) {
    put(solid(g), box(P, front, PX[k], PY, PX[k] + PW, PY + PD, DZ, PZ, 2, 1));
    let d = "";
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const [x, y] = well(k, i, j); d += poly(disc(x, y, 1.6).map((q) => P(q.u, q.v, PZ))); }
    mk("path", { d, class: "nf lo" }, g);
  }
  const mark = mk("circle", { r: 2.4, class: "dot" }, g);
  const beamB = solid(g), barrel = solid(g), tip = solid(g), head = solid(g), beamF = solid(g);

  const [rx, ry] = well(...REST);
  const hx = tween(rx), hy = tween(ry), dz = tween(0);
  let last = "";
  function draw(x, y, z) {
    const key = x.toFixed(2) + "," + y.toFixed(2) + "," + z.toFixed(2);
    if (key === last) return;
    last = key;
    put(beamB, box(P, front, x - 5, 2, x + 5, y - 9, WH - 10, WH - 3));
    const te = HB - TIP - z * depth;
    put(barrel, prism(P, front, disc(x, y, 2.6), disc(x, y, 1.8), te + 9, HB));
    const cone = disc(x, y, 1.9).map((q) => P(q.u, q.v, te + 9)).concat(disc(x, y, 0.5).map((q) => P(q.u, q.v, te)));
    put(tip, { sil: poly(hull(cone)), crease: "" });
    put(head, box(P, front, x - 10, y - 9, x + 10, y + 9, HB, WH + 8, 3, 1.2));
    put(beamF, y + 9 < D - 14 ? box(P, front, x - 5, y + 9, x + 5, D - 14, WH - 10, WH - 3) : { sil: "", crease: "" });
  }

  let act = null;
  const B = register(stage, (_dt, now) => {
    const x = tval(hx, now), y = tval(hy, now);
    tset(dz, act && Math.abs(x - hx.to) + Math.abs(y - hy.to) < 0.5 ? DROP : 0, now, 0);
    draw(x, y, tval(dz, now));
    return !tdone(hx, now) || !tdone(hy, now) || !tdone(dz, now);
  });
  bag.add(B.unregister);

  function hit(p) {
    if (!p) return null;
    const [x, y] = unproj(C, p[0], p[1], PZ);
    const k = PX.findIndex((x0) => x > x0 - 1 && x < x0 + PW + 1);
    if (k < 0 || y < PY - 1 || y > PY + PD + 1) return null;
    return [k, clamp(Math.round((x - PX[k] - 3.5) / 5), 0, 5), clamp(Math.round((y - PY - 4.5) / 5), 0, 3)];
  }
  let key = "-";
  function aim(p) {
    const h = hit(p), nk = h ? h.join() : "";
    if (nk === key) return;
    key = nk; act = h;
    const [x, y] = well(...(h || REST)), now = performance.now();
    tset(hx, x, now, 0); tset(hy, y, now, 0);
    const q = P(x, y, PZ);
    mark.setAttribute("cx", q[0]); mark.setAttribute("cy", q[1]);
    read.textContent = h ? h[0] + 1 + "·" + "ABCD"[h[2]] + (h[1] + 1) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "liquidhandler",
  means: "A liquid handling robot: the gantry carries its pipette head to the well under the pointer and lowers the tip into it.",
  rules: [1, 3, 5, 8],
  range: [0.2, 1, 1],
  tour: [[146, 178], [192, 197], [239, 216], null],
  mount,
});
