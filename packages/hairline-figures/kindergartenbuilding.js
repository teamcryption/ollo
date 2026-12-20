/**
 * Kindergarten: three small house-shaped volumes in a row, each with one huge
 * round window in its gable, an arched door in the middle one, a slide coming
 * out of the side of the last, and a sandpit in the yard. The pointer turns
 * the round windows on their upright pins, the nearest farthest. At rest they
 * stand a little turned, one bright. The slider is how far they turn.
 *
 * The pattern: a falloff along a row, one spring per window; the hit is the
 * pointer's screen x along the resting gables.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HW = 18, R = 14;
// each house: left x, front y, eave z, ridge z, window centre z
const HOUSES = [[0, 46, 31, 50, 25], [37, 54, 42, 61, 39], [74, 44, 29, 48, 23]], REST = [5, 16, 9], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-7, -5, 0], [146, -5, 0], [146, 84, -4], [-7, 84, -4], [55, 0, 64]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), o = rrect(x0, y0, x1, y1, r, 8), i = rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.2), 8);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (par, pts, cls = "sil", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, par);
  const lines = (par, list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  // a disc standing on its pin at (x, y, z), turned by a: its points at radius r, shifted t along its own normal
  const wheel = (x, y, z, r, a, t = 0) => Array.from({ length: 40 }, (_, i) => {
    const q = i * Math.PI / 20, c = r * Math.cos(q);
    return P(x + c * Math.cos(a) - t * Math.sin(a), y + c * Math.sin(a) + t * Math.cos(a), z + r * Math.sin(q));
  });

  box(g, -7, -5, 146, 84, -4, 0, 9, 1.8);
  const wins = HOUSES.map(([x, y, ze, zr, zw], k) => {
    const x1 = x + 2 * HW, m = x + HW, s = (zr - ze) / HW, o = 2.4, zo = ze - o * s;
    // side wall, gable, then the roof slope that faces us and the thin verge on the gable
    face(g, [[x1, 0, 0], [x1, y, 0], [x1, y, ze], [x1, 0, ze]]);
    face(g, [[x, y, 0], [x1, y, 0], [x1, y, ze], [m, y, zr], [x, y, ze]]);
    face(g, [[m, -2, zr + 2.4], [m, y + 2, zr + 2.4], [x1 + o, y + 2, zo + 2.4], [x1 + o, -2, zo + 2.4]]);
    const seams = [];
    for (let v = 5; v < y; v += 8) seams.push([[m + 0.6, v, zr + 1.8], [x1 + o - 0.6, v, zo + 3]]);
    lines(g, seams);
    face(g, [[x - o, y + 2, zo], [x - o, y + 2, zo + 2.4], [m, y + 2, zr + 2.4], [x1 + o, y + 2, zo + 2.4], [x1 + o, y + 2, zo], [m, y + 2, zr]], "sil", 0.6);
    if (k === 1) {
      const arch = (w, h) => [[m - w, y, 0], ...Array.from({ length: 13 }, (_, i) => [m - w * Math.cos(i * Math.PI / 12), y, h + w * Math.sin(i * Math.PI / 12)]), [m + w, y, 0]].map((p) => P(...p));
      mk("path", { d: poly(arch(7.5, 12)) }, g);
      mk("path", { class: "nf lo", d: open(arch(5.8, 12)) + seg(P(m, y, 0), P(m, y, 17.6)) }, g);
      box(g, m - 11, y, m + 11, y + 7, 0, 2, 1.4, 0.9);
    }
    // the round opening with its reveal, and the room's shelf seen through it
    mk("path", { d: poly(wheel(m, y, zw, R + 1.2, 0)) }, g);
    mk("path", { class: "nf lo", d: poly(wheel(m, y, zw, R, 0)) }, g);
    const par = mk("g", {}, g);
    return { k, m, y, z: zw, sil: mk("path", { class: "sil" }, par), d: mk("path", { class: "nf lo" }, par), sp: spring(REST[k]), last: NaN };
  });
  function draw(w) {
    const a = w.sp.x * Math.PI / 180, y = w.y + 0.6, r = R - 0.4;
    w.sil.setAttribute("d", poly(hull([...wheel(w.m, y, w.z, r, a, -1), ...wheel(w.m, y, w.z, r, a, 1)])));
    const q = (t, z, n = 1) => P(w.m + t * Math.cos(a) - n * Math.sin(a), y + t * Math.sin(a) + n * Math.cos(a), w.z + z), e = r - 1.8;
    w.d.setAttribute("d", poly(wheel(w.m, y, w.z, e, a, 1)) + seg(q(0, -e), q(0, e)) + seg(q(-e, 0), q(e, 0)));
  }

  // the slide: a hatch in the last house's side, a landing, and the chute down into the yard
  const X = 110, S0 = 14, S1 = 27;
  face(g, [[X, S0, 14], [X, S1, 14], [X, S1, 25], [X, (S0 + S1) / 2, 25.5], [X, S0, 25]], "", 2);
  const run = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; run.push([X + t * 29, 14 * (1 - t) * (1 - t) * (1 + 1.2 * t) + 1.6]); }
  lines(g, [[[118, S1, 0], [118, S1, 9]], [[118, S0, 0], [118, S0, 9]]], "nf");
  mk("path", { class: "sil", d: poly([...run.map(([x, z]) => P(x, S0, z + 3.4)), ...run.slice().reverse().map(([x, z]) => P(x, S0, z))]) }, g);
  mk("path", { d: poly([...run.map(([x, z]) => P(x, S0, z)), ...run.slice().reverse().map(([x, z]) => P(x, S1, z))]) }, g);
  mk("path", { class: "sil", d: poly([...run.map(([x, z]) => P(x, S1, z + 3.4)), ...run.slice().reverse().map(([x, z]) => P(x, S1, z - 1.4))]) }, g);

  // the sandpit with a ball, in the yard before the last house
  const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  put(solid(g), prism(P, front, disc(116, 59, 15), disc(116, 59, 13), 0, 3));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(116, 59, 11.6), 2.4)) }, g);
  const [bx, by] = P(112, 62, 6.4);
  const ball = (k) => poly(Array.from({ length: 32 }, (_, i) => [bx + 8 * k * Math.cos(i * Math.PI / 16), by + 8 * Math.sin(i * Math.PI / 16)]));
  mk("path", { class: "sil", d: ball(1) }, g);
  mk("path", { class: "nf lo", d: ball(0.42) }, g);

  const B = register(stage, (dt) => {
    let mv = false;
    for (const w of wins) {
      if (stepS(w.sp, dt)) mv = true;
      if (w.sp.x !== w.last) { w.last = w.sp.x; draw(w); }
    }
    return mv;
  });
  bag.add(B.unregister);
  const mids = wins.map((w) => P(w.m, w.y, w.z)[0]), gap = mids[2] - mids[1];
  function aim(p) {
    const on = p && p[0] > mids[0] - 60 && p[0] < mids[2] + 130 && p[1] > 20 && p[1] < 306;
    let pick = FAV, best = 1e9;
    wins.forEach((w) => {
      const d = on ? Math.abs(mids[w.k] - p[0]) : 0;
      if (on && d < best) { best = d; pick = w.k; }
      w.sp.t = on ? reach * (44 + 56 * Math.exp(-Math.pow(d / gap, 2) * 0.8)) : REST[w.k];
    });
    for (const w of wins) w.sil.classList.toggle("hi", w.k === pick);
    read.textContent = on ? Math.round(wins[pick].sp.t) + "°" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "kindergartenbuilding",
  means: "A kindergarten of three little houses with a slide: the pointer turns their huge round windows open, the nearest one farthest.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1.25],
  tour: [[118, 123], [159, 130], [225, 177], null],
  mount,
});
