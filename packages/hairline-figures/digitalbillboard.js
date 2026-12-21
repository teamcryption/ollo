/**
 * Digital billboard: a corner building on a pavement, windows up its left
 * face, a door with steps and a shop window on its right face, a rooftop
 * unit, and above the door a big LED screen cabinet whose tiles are rows of
 * flaps hinged at their tops. The pointer picks a row on the screen's face:
 * that row flips out, the rows beside it a little, staggered from it. At
 * rest one row stands half flipped, bright. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is read on the cabinet's face
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 50, H = 72, CX = W + 2.5, NR = 6, NC = 5, Y0 = 4, Y1 = 46, Z0 = 26, Z1 = 68, RH = 7, TH = 6.2;
const REST = [0, 8, 50, 12, 0, 0], FAV = 2;

function faceUV(P, o, u, v, sx, sy) {
  const A = P(...o), B = P(o[0] + u[0], o[1] + u[1], o[2] + u[2]), E = P(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
  const ax = B[0] - A[0], ay = B[1] - A[1], bx = E[0] - A[0], by = E[1] - A[1], px = sx - A[0], py = sy - A[1], det = ax * by - ay * bx;
  return [(px * by - py * bx) / det, (ax * py - ay * px) / det];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-6, -6, -2], [W + 14, -6, -2], [-6, D + 8, -2], [W + 14, D + 8, -2], [0, 0, H + 8], [CX + 7, Y0, Z1], [CX + 7, Y1, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const m = Math.min(x1 - x0, y1 - y0) / 2, [o, i] = rings(x0, y0, x1, y1, Math.min(r, m), Math.min(b, m * 0.6)), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const onY = (u0, v0, u1, v1) => poly(rrect(u0, v0, u1, v1, 0.8, 2).map((q) => P(q.u, D, q.v)));
  const onX = (x, u0, v0, u1, v1) => poly(rrect(u0, v0, u1, v1, 0.8, 2).map((q) => P(x, q.u, q.v)));

  // pavement, then the building with its parapet, windows, door and shop window
  box(-6, -6, W + 14, D + 8, -2, 0, 3, 1.4);
  const bld = box(0, 0, W, D, 0, H, 2, 1.2);
  mk("path", { class: "nf lo", d: poly(rrect(3, 3, W - 3, D - 3, 1, 3).map((q) => P(q.u, q.v, H))) }, bld.g);
  let win = "";
  for (let c = 0; c < 3; c++) for (let j = 0; j < 4; j++) win += onY(7 + c * 17, 9 + j * 15, 16 + c * 17, 18 + j * 15);
  win += onX(W, 18, 0, 30, 19) + onX(W, 35, 5, 46, 19) + onX(W, 4, 5, 13, 19) + seg(P(W, 28, 8), P(W, 28, 11));
  mk("path", { class: "nf lo", d: win }, bld.g);
  box(W, 15, W + 7, 33, 0, 2.4, 1, 0.6);
  box(W, 15, W + 3.5, 33, 2.4, 4.8, 1, 0.6);
  box(12, 10, 30, 26, H, H + 7, 2, 1);
  // the screen cabinet
  box(W, Y0 - 2, CX, Y1 + 2, Z0 - 2, Z1 + 2, 1, 0.5);

  const rows = [];
  for (let r = NR - 1; r >= 0; r--) rows[r] = { r, el: mk("path", { class: "sil" }, g), a: tween(REST[r]), last: NaN };
  const tw = (Y1 - Y0) / NC;
  function draw(row, a) {
    if (a === row.last) return;
    row.last = a;
    const s = Math.sin((a * Math.PI) / 180) * TH, c = Math.cos((a * Math.PI) / 180) * TH, zt = Z1 - row.r * RH - 0.4;
    let d = "";
    for (let k = 0; k < NC; k++) {
      const ya = Y0 + k * tw + 0.5, yb = ya + tw - 1;
      d += poly([P(CX, ya, zt), P(CX, yb, zt), P(CX + s, yb, zt - c), P(CX + s, ya, zt - c)]);
    }
    row.el.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const row of rows) { draw(row, tval(row.a, now)); if (!tdone(row.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [y, z] = faceUV(P, [CX, 0, 0], [0, 1, 0], [0, 0, 1], sx, sy);
    if (y < Y0 - 1 || y > Y1 + 1 || z < Z0 - 1 || z > Z1 + 1) return -1;
    return clamp(Math.floor((Z1 - z) / RH), 0, NR - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rows.forEach((row, r) => {
      const d = Math.abs(r - a), t = a < 0 ? REST[r] : d === 0 ? 105 : d === 1 ? 62 : d === 2 ? 30 : d === 3 ? 10 : 0;
      tset(row.a, t, now, from < 0 ? 0 : Math.abs(r - from) * stag);
      row.el.classList.toggle("hi", r === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "row " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "digitalbillboard",
  means: "A corner building with an LED screen: the row of tiles under the pointer flips out, the rows beside it a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[243, 137], [243, 162], [243, 187], null],
  mount,
});
