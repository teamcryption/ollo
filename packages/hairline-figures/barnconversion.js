/**
 * Barn conversion: a steep dark-boarded barn turned into a home, its whole
 * gable glazed over a wood stove and its flue, and two tall barn doors hung
 * from a rail along its side. The pointer along the side rolls the doors
 * apart, the one it is on going farther, and the kitchen shows behind. At
 * rest they stand a little open, one bright. The slider is how far they roll.
 *
 * The pattern: one continuous value along a fixed line, on springs; the hit
 * is the pointer's screen x along the resting wall.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 98, D = 46, ZE = 40, ZR = 66, M = D / 2, DX = [25, 49, 73], DH = 35, REST = [1, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.08);
  fit(C, [[-8, -8, 0], [112, -8, 0], [112, 64, -4], [-8, 64, -4], [-3, M, ZR + 3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const roofZ = (y) => ZR - Math.abs(y - M) * (ZR - ZE) / M;

  box(g, -8, -8, 112, 64, -4, 0, 7, 1.8);
  // the boarded side wall, its boards close together, and the doorway with the kitchen in it
  face(g, [[0, D, 0], [L, D, 0], [L, D, ZE], [0, D, ZE]]);
  const boards = [];
  for (let x = 3; x < L; x += 3) boards.push([[x, D, x > DX[0] && x < DX[2] ? DH + 1 : 0.5], [x, D, ZE - 1]]);
  lines(g, boards);
  face(g, [[DX[0], D, 0], [DX[2], D, 0], [DX[2], D, DH], [DX[0], D, DH]], "", 0.6);
  lines(g, [[[DX[0] + 3, D, 2.5], [DX[0] + 3, D, DH]], [[DX[0], D, 0], [DX[0] + 3, D, 2.5]], [[DX[0] + 3, D, 2.5], [DX[2], D, 2.5]]]);
  lines(g, [12, 24, 36].map((y) => [[DX[0] + 3, D, (D - y) * 0.816], [DX[2], D, (D - y) * 0.816]]).slice(1));
  box(g, 26, 26, 46, 34, 0, 12, 0.6, 0.6);
  box(g, 25, 25, 47, 35, 12, 13.6, 0.8, 0.7);

  for (const x of [29, 37, 45]) {
    const top = ringAt(P, circ(2.2, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + 40 })), 8);
    lines(g, [[[x - 1.4, 40, 8], [x - 1.8, 40, 0]], [[x + 1.4, 40, 8], [x + 1.8, 40, 0]]], "nf");
    mk("path", { class: "sil", d: poly(top) }, g);
  }

  // the gable: a frame of glass from wall to ridge, the stove standing behind it
  face(g, [[L, 0, 0], [L, D, 0], [L, D, ZE], [L, M, ZR], [L, 0, ZE]]);
  face(g, [[L, 3, 1.5], [L, D - 3, 1.5], [L, D - 3, ZE - 1], [L, M, ZR - 6], [L, 3, ZE - 1]], "nf", 0.8);
  const sx = L - 12, at = (r, z) => ringAt(P, circ(r, 24).map((q) => ({ ...q, u: q.u + sx, v: q.v + 12 })), z);
  mk("path", { class: "nf lo", d: poly(at(8, 0)) }, g);
  for (const [a, b] of [[-3, -3], [3, -3], [3, 3]]) lines(g, [[[sx + a, 12 + b, 0], [sx + a, 12 + b, 5]]], "nf");
  mk("path", { class: "sil", d: poly(hull([...at(1.5, 18), ...at(1.5, 42)])) }, g);
  mk("path", { class: "sil", d: poly(hull([...at(5, 4), ...at(5, 18)])) }, g);
  mk("path", { class: "nf lo", d: poly(at(4, 18)) }, g);
  face(g, [[sx + 5, 9.4, 7.5], [sx + 5, 14.6, 7.5], [sx + 5, 14.6, 14], [sx + 5, 9.4, 14]], "nf", 1.6);
  lines(g, [[[L, M, 1.5], [L, M, ZR - 6]], [[L, 13, 1.5], [L, 13, roofZ(13) - 5]], [[L, 33, 1.5], [L, 33, roofZ(33) - 5]], [[L, 3, 27], [L, D - 3, 27]]], "nf");

  // the rail and the two doors, drawn over the doorway
  box(g, 1, D, 97, D + 1.6, DH + 1, DH + 2.6, 0.4, 0.4);
  const doors = [0, 1].map((k) => {
    const par = mk("g", {}, g);
    return { k, s: solid(par), d: mk("path", { class: "nf lo" }, par), h: mk("path", { class: "nf" }, par), sp: spring(REST[k]), last: NaN };
  });
  function draw(o) {
    const x0 = DX[o.k] + (o.k ? o.sp.x : -o.sp.x) + 0.2, x1 = x0 + 23.6, y = D + 3.4, q = (x, z) => P(x, y, z);
    const [r, i] = rings(x0, D + 1, x1, y, 0.6, 0.6);
    put(o.s, prism(P, front, r, i, 0.6, DH));
    o.d.setAttribute("d", poly([q(x0 + 2, 2.6), q(x1 - 2, 2.6), q(x1 - 2, DH - 2), q(x0 + 2, DH - 2)]) + seg(q(x0 + 2, 14), q(x1 - 2, 14)) + seg(q(x0 + 2, o.k ? 14 : 2.6), q(x1 - 2, o.k ? 2.6 : 14)) + seg(q(x0 + 2, o.k ? DH - 2 : 14), q(x1 - 2, o.k ? 14 : DH - 2)));
    o.h.setAttribute("d", [x0 + 4.5, x1 - 4.5].map((x) => seg(q(x, DH - 3), q(x, DH + 2.4))).join(""));
  }

  // the roof: one steep slope of standing seams toward the viewer, with its verge
  const e = -3, f = L + 3, yo = D + 2.4, zo = roofZ(yo);
  face(g, [[e, M, ZR + 3], [e, yo, zo + 2], [e, yo, zo], [f, yo, zo], [f, M, ZR], [f, -2.4, zo], [f, -2.4, zo + 2], [f, M, ZR + 3]]);
  const seams = [[[e, yo, zo + 2], [f, yo, zo + 2]], [[f, yo, zo + 2], [f, M, ZR + 3]]];
  for (let x = e + 4; x < f - 1; x += 6) seams.push([[x, M, ZR + 2.6], [x, yo, zo + 2.3]]);
  lines(g, seams);

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of doors) {
      if (stepS(o.sp, dt)) m = true;
      if (o.sp.x !== o.last) { o.last = o.sp.x; draw(o); }
    }
    return m;
  });
  bag.add(B.unregister);
  const a = P(0, D, 14)[0], b = P(L, D, 14)[0];
  function aim(p) {
    const on = p && p[0] > a - 20 && p[0] < b + 100 && p[1] > 20 && p[1] < 300;
    const u = on ? clamp((p[0] - a) / (b - a), 0, 1) : 0, pick = on ? (u > 0.5 ? 1 : 0) : 1;
    doors[0].sp.t = on ? reach * lerp(23, 17, u) : REST[0];
    doors[1].sp.t = on ? reach * lerp(17, 23, u) : REST[1];
    for (const o of doors) o.s.sil.classList.toggle("hi", o.k === pick);
    read.textContent = on ? Math.round((doors[0].sp.t + doors[1].sp.t) * 8) + " cm" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "barnconversion",
  means: "A barn made into a home, its gable all glass over a wood stove: the pointer rolls the big side doors apart along their rail.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.04],
  tour: [[100, 163], [185, 205], [238, 232], null],
  mount,
});
