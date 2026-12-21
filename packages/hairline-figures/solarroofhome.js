/**
 * Solar carport: a canopy of eight solar panels on a beam between two posts,
 * an electric car parked under it and plugged into a charger at the bay's
 * end. The canopy turns on its beam: the nearer the pointer comes to the
 * front of the drive, the steeper the panels lean toward it. At rest they
 * lean a little, the canopy bright. The slider is the steepest lean.
 *
 * The pattern: one part tilts about an axis (spring on the angle).
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XE = 104, YE = 72, Z0 = 4, RX0 = 6, RX1 = 94, AY = 31, AZ = 52, HW = 27, T = 3, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 2.1, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [XE, 0, 0], [0, YE, 0], [XE, YE, 0], [RX0, AY - 20, AZ + 18], [RX1, AY - 20, AZ + 18]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(0, 0, XE, YE, 6, 2, 0, Z0);
  // the bay's painted lines
  mk("path", { d: seg(P(12, 10, Z0), P(88, 10, Z0)) + seg(P(12, 54, Z0), P(88, 54, Z0)) + seg(P(12, 10, Z0), P(12, 54, Z0)), class: "nf lo" }, g);
  const post = (x) => { box(x - 4.5, AY - 6, x + 4.5, AY + 6, 2, 1, Z0, Z0 + 2.5); box(x - 2, AY - 2.6, x + 2, AY + 2.6, 1.6, 0.6, Z0 + 2.5, AZ - 2); };
  post(RX0 + 4);

  // the car, nose to the right: wheels, body, tapered glass cabin
  const A = 22, B1 = 78, Y0 = 18, Y1 = 46, zb = Z0 + 3.5;
  const wheel = (cx, y, r, cls) => { const q = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; q.push(P(cx + r * Math.cos(t), y, Z0 + 5 + r * Math.sin(t))); } mk("path", { d: poly(q), class: cls }, g); };
  box(A, Y0, B1, Y1, 6, 2, zb, zb + 10);
  const foot = rrect(A + 5, Y0 + 1.5, B1 - 15, Y1 - 1.5, 5, 5), top = rrect(A + 12, Y0 + 4, B1 - 26, Y1 - 4, 4, 5), inn = rrect(A + 13.6, Y0 + 5.6, B1 - 27.6, Y1 - 5.6, 3, 5);
  mk("path", { d: poly(hull(ringAt(P, foot, zb + 10).concat(ringAt(P, top, zb + 19)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inn, zb + 19)), class: "nf lo" }, g);
  const side = (u) => P(u, Y1 - 2.4, zb + 11.5), up = (u) => P(u, Y1 - 3.8, zb + 17.5);
  mk("path", { d: poly(fillet([side(A + 10), side(A + 28), up(A + 28), up(A + 14)], [3, 2, 2, 3])) + poly(fillet([side(A + 31), side(B1 - 20), up(B1 - 27), up(A + 31)], [2, 3, 3, 2])), class: "nf lo" }, g);
  for (const x of [A + 11, B1 - 11]) { wheel(x, Y1, 5.6, "sil"); wheel(x, Y1, 2.6, "nf lo"); }
  for (const y of [Y0 + 5, Y1 - 10]) mk("path", { d: seg(P(B1, y, zb + 6.5), P(B1, y + 5, zb + 6.5)), class: "nf" }, g);
  // the plug lead: from the car's nose to the charger
  post(RX1 - 4);
  box(89, 52, 97, 60, 2, 1.2, Z0, Z0 + 23);
  mk("path", { d: poly(fillet([P(91, 60, Z0 + 14), P(95, 60, Z0 + 14), P(95, 60, Z0 + 19.5), P(91, 60, Z0 + 19.5)], [2, 2, 2, 2])), class: "nf" }, g);
  const a = P(90, 60, Z0 + 11), b = P(B1 - 4, Y1, zb + 7);
  mk("path", { d: `M${a[0]} ${a[1]}C${a[0] - 4} ${a[1] + 26} ${b[0] - 6} ${b[1] + 30} ${b[0]} ${b[1]}`, class: "nf sil" }, g);
  mk("ellipse", { cx: b[0], cy: b[1], rx: 2.6, ry: 3, class: "sil" }, g);

  const roof = solid(g), cells = mk("path", { class: "nf" }, roof.g), wires = mk("path", { class: "nf lo" }, roof.g);
  let last = NaN;
  function draw(deg) {
    deg = Math.round(deg * 20) / 20;
    if (deg === last) return;
    last = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const Q = (x, v, n) => P(x, AY + v * c + n * s, AZ - v * s + n * c);
    const plate = (d, n) => fillet([[RX0 - 2 + d, -HW + d], [RX1 + 2 - d, -HW + d], [RX1 + 2 - d, HW - d], [RX0 - 2 + d, HW - d]], [3, 3, 3, 3]).map(([x, v]) => Q(x, v, n));
    const up = plate(0, T);
    roof.sil.setAttribute("d", poly(hull(up.concat(plate(0, 0)))));
    roof.cr.setAttribute("d", poly(plate(1.2, T)));
    let d = "", w = "";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x0 = lerp(RX0 + 1, RX1 - 1, i / 4) + 1, x1 = lerp(RX0 + 1, RX1 - 1, (i + 1) / 4) - 1, v0 = j ? 1 : -HW + 3, v1 = v0 + HW - 4;
      d += poly(fillet([[x0, v0], [x1, v0], [x1, v1], [x0, v1]], [1.2, 1.2, 1.2, 1.2]).map(([x, v]) => Q(x, v, T)));
      w += seg(Q((x0 + x1) / 2, v0, T), Q((x0 + x1) / 2, v1, T));
      for (const t of [1 / 3, 2 / 3]) w += seg(Q(x0, lerp(v0, v1, t), T), Q(x1, lerp(v0, v1, t), T));
    }
    cells.setAttribute("d", d); wires.setAttribute("d", w);
  }

  roof.sil.classList.add("hi");
  const ang = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (sx < 40 || sx > 360 || sy < 24 || sy > 305 || x + y < -150) return leave();
    ang.t = lerp(0, 24 + 18 * reach, clamp((y + 45) / (YE + 25), 0, 1));
    read.textContent = Math.round(ang.t) + "°";
    B.wake();
  }
  function leave() { ang.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "solarroofhome",
  means: "A solar carport over an electric car on charge: the panel roof turns on its beam and leans toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[132, 232], [250, 160], [200, 250], null],
  mount,
});
