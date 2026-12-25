/**
 * Hanok: a tiled house in a U round its courtyard, two wings reaching out
 * from the hall at the back, all on a stone terrace with a raised floor, and
 * jars standing in the yard. The pointer slides the paper doors apart on the
 * side it is near, the other side opening less, while the roof rises off the
 * beams. At rest each row stands a little open, one door bright. The slider
 * is how far they slide.
 *
 * The pattern: a continuous value along two fixed lines, on springs; the hit
 * is the pointer's place along each row at rest.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const F = 8, T = 34, ZE = 33, ZR = 48, O = 5, PW = 14, LIFT = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.94);
  fit(C, [[-10, -10, 0], [116, -10, 0], [116, 106, -4], [-10, 106, -4], [12, 12, ZR + 4 + 20]], 200, 166);
  const P = proj(C), front = facing(C), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  let g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "sil", r = 0.6) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, g);
  const lines = (list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, g);
  const lift = (t) => 3 * Math.abs(2 * t - 1) ** 3;
  // one tiled slope: ridge a-b above, eave c-d below, its ends swept up, tile rows running down it
  const slope = (a, b, c, d, n) => {
    const at = (p, q, t, z = 0) => P(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t) + z), E = [], U = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; E.push(at(c, d, t, lift(t))); U.push(at(c, d, t, lift(t) - 2)); }
    mk("path", { class: "sil", d: poly([P(...a), ...E, P(...b)]) }, g);
    mk("path", { class: "sil", d: poly([...E, ...U.reverse()]) }, g);
    let s = "";
    for (let i = 1; i < n; i++) { const t = i / n; s += seg(at(a, b, t), at(c, d, t, lift(t))); }
    mk("path", { class: "nf lo", d: s }, g);
  };
  // the end of a wing: the gable that goes up with the roof, and the verge over it
  const gable = (xm, w, y, wall) => {
    const e = w + O;
    face([[xm - w, wall, T], [xm + w, wall, T], [xm, wall, ZR - 3]]);
    return () => face([[xm - e, y, ZE + 3], [xm, y, ZR], [xm + e, y, ZE + 3], [xm + e, y, ZE + 1], [xm, y, ZR - 4], [xm - e, y, ZE + 1]]);
  };
  // a wing with its roof off: the tops of its walls, and the beams that cross it
  const rim = (x0, y0, x1, y1, beams) => {
    mk("path", { class: "sil", d: poly(ringAt(P, rrect(x0, y0, x1, y1, 0.6), T)) }, g);
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x0 + 2, y0 + 2, x1 - 2, y1 - 2, 0.5), T)) }, g);
    lines(beams, "nf");
  };

  // the yard, and the stone terrace under the three wings
  box(-10, -10, 116, 106, -4, 0, 6, 1.8);
  box(-4, -4, 108, 30, 0, 4, 1, 1);
  box(-4, 26, 30, 94, 0, 4, 1, 1);

  // a row of four paper doors on two tracks; behind them the room, its mat and its table
  const rows = [];
  const row = (id, at, u0, rest) => {
    const u1 = u0 + 4 * PW, q = (u, z) => at(u, 0, z);
    mk("path", { class: "", d: poly([q(u0, F), q(u1, F), q(u1, T), q(u0, T)]) }, g);
    mk("path", { class: "nf lo", d: seg(q(u0 + 2, F + 13), q(u1 - 2, F + 13)) + seg(q(u0 + 2 * PW, F + 13), q(u0 + 2 * PW, T - 1)) }, g);
    return { id, at, u0, u1, rest, sp: [spring(rest[0]), spring(rest[1])], last: [NaN, NaN], doors: [] };
  };
  const doors = (r) => {
    for (const k of [0, 3, 1, 2]) {
      const p = mk("g", {}, g);
      r.doors.push({ k, sil: mk("path", { class: "sil" }, p), cr: mk("path", { class: "nf lo" }, p) });
    }
    rows.push(r);
  };
  function draw(r) {
    for (const d of r.doors) {
      const side = d.k < 2 ? 0 : 1, inner = d.k === 1 || d.k === 2, s = inner ? r.sp[side].x * (side ? 1 : -1) : 0;
      const a = r.u0 + d.k * PW + s + 0.3, b = a + PW - 0.6, q = (u, z) => r.at(u, inner ? 1.6 : 0.4, z), m = (a + b) / 2;
      d.sil.setAttribute("d", poly([q(a, F + 0.4), q(b, F + 0.4), q(b, T - 1), q(a, T - 1)]));
      let c = poly([q(a + 1.8, F + 8), q(b - 1.8, F + 8), q(b - 1.8, T - 3), q(a + 1.8, T - 3)]) + seg(q(m, F + 8), q(m, T - 3));
      for (const z of [F + 13, F + 18]) c += seg(q(a + 1.8, z), q(b - 1.8, z));
      d.cr.setAttribute("d", c);
    }
  }

  // the hall at the back
  box(0, 0, 104, 24, 4, F, 0.6, 0.6);
  box(27, 24, 82, 29, 4, F, 0.6, 0.7);
  rim(0, 0, 104, 24, [38, 52, 66, 80].map((x) => [[x, 2, T], [x, 22, T]]));
  face([[0, 24, F], [104, 24, F], [104, 24, T], [0, 24, T]]);
  const A = row(0, (u, o, z) => P(u, 24 + o, z), 27, [3, 2]);
  box(40, 13, 56, 20, F + 3, F + 5, 0.8, 0.6);
  doors(A);

  // the left wing, its doors on the yard
  box(24, 29, 29, 90, 4, F, 0.6, 0.7);
  rim(0, 22, 24, 90, [38, 54, 72].map((y) => [[2, y, T], [22, y, T]]));
  face([[24, 24, F], [24, 90, F], [24, 90, T], [24, 24, T]]);
  const E = row(1, (u, o, z) => P(24 + o, u, z), 31, [4, 8]);
  box(12, 46, 20, 64, F + 3, F + 5, 0.8, 0.6);
  doors(E);
  face([[0, 90, F], [24, 90, F], [24, 90, T], [0, 90, T]]);
  face([[6, 90, F + 8], [18, 90, F + 8], [18, 90, T - 4], [6, 90, T - 4]], "nf");
  lines([[[12, 90, F + 8], [12, 90, T - 4]], [[6, 90, F + 13], [18, 90, F + 13]], [[6, 90, F + 18], [18, 90, F + 18]], [[0.5, 90, F + 4], [23.5, 90, F + 4]]]);

  // the yard: a step stone before each row, stepping stones and a group of jars
  box(38, 46, 46, 62, 0, 3, 2, 1);
  const round = (x, y, r, z, n = 24) => ringAt(P, circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  for (const [x, y, r] of [[58, 56, 4], [69, 62, 4.4], [79, 71, 4], [88, 81, 4.6]]) mk("path", { class: "nf", d: poly(round(x, y, r, 0)) }, g);
  for (const [x, y, k] of [[46, 90, 1.15], [58, 92, 1], [51, 99, 0.85]]) {
    const b = [[3, 0], [5.2, 5], [5.4, 8], [3.8, 12]].flatMap(([r, z]) => round(x, y, r * k, z * k));
    mk("path", { class: "sil", d: poly(hull(b)) }, g);
    mk("path", { class: "sil", d: poly(hull([...round(x, y, 4.4 * k, 12 * k), ...round(x, y, 4.4 * k, 13.4 * k)])) }, g);
    mk("path", { class: "nf lo", d: poly(round(x, y, 3.2 * k, 13.4 * k)) }, g);
  }

  // the right wing, shorter, its windows on the outside
  box(76, 26, 108, 52, 0, 4, 1, 1);
  box(80, 0, 104, 48, 4, F, 0.6, 0.6);
  rim(80, 0, 104, 48, [14, 30].map((y) => [[82, y, T], [102, y, T]]));
  face([[104, 0, F], [104, 48, F], [104, 48, T], [104, 0, T]]);
  for (const y of [5, 27]) {
    face([[104, y, F + 8], [104, y + 15, F + 8], [104, y + 15, T - 5], [104, y, T - 5]], "nf");
    lines([[[104, y + 7.5, F + 8], [104, y + 7.5, T - 5]], [[104, y, F + 13], [104, y + 15, F + 13]], [[104, y, F + 18], [104, y + 15, F + 18]]]);
  }
  face([[80, 48, F], [104, 48, F], [104, 48, T], [80, 48, T]]);
  face([[86, 48, F + 8], [98, 48, F + 8], [98, 48, T - 4], [86, 48, T - 4]], "nf");
  lines([[[92, 48, F + 8], [92, 48, T - 4]], [[86, 48, F + 13], [98, 48, F + 13]], [[86, 48, F + 18], [98, 48, F + 18]], [[80.5, 48, F + 4], [103.5, 48, F + 4]]]);

  // the roof over all three, one group that rises
  const house = g, roof = mk("g", {}, g);
  g = roof;
  slope([12, 12, ZR], [92, 12, ZR], [29, 29, ZE], [75, 29, ZE], 10);
  const endL = gable(12, 12, 95, 90);
  slope([12, 12, ZR], [12, 95, ZR], [29, 29, ZE], [29, 95, ZE], 13);
  endL();
  box(10.4, 8, 13.6, 97, ZR - 1, ZR + 2.4, 1, 0.8);
  const endR = gable(92, 12, 53, 48);
  box(10, 10.4, 92, 13.6, ZR - 1, ZR + 2.4, 1, 0.8);
  slope([92, 53, ZR], [92, 12, ZR], [109, 53, ZE], [109, -5, ZE], 11);
  endR();
  box(90.4, 10.4, 93.6, 55, ZR - 1, ZR + 2.4, 1, 0.8);
  g = house;

  const up = spring(0);
  let upLast = NaN;
  const B = register(stage, (dt) => {
    let m = false;
    for (const r of rows) {
      for (const s of r.sp) if (stepS(s, dt)) m = true;
      if (r.sp[0].x !== r.last[0] || r.sp[1].x !== r.last[1]) { r.last = r.sp.map((s) => s.x); draw(r); }
    }
    if (stepS(up, dt)) m = true;
    if (up.x !== upLast) { upLast = up.x; roof.setAttribute("transform", `translate(0 ${(-up.x * kz).toFixed(2)})`); }
    return m;
  });
  bag.add(B.unregister);
  for (const r of rows) { r.a = r.at(r.u0, 0, 20); r.b = r.at(r.u1, 0, 20); }
  // the left wing's row ends where the hall's begins: the screen x between them says which side is near
  const split = (rows[0].a[0] + rows[1].a[0]) / 2;
  let held = null;
  function aim(p) {
    const on = p && p[0] > 20 && p[0] < 380 && p[1] > 25 && p[1] < 305, near = on && p[0] < split ? 1 : 0;
    let pick = [1, 2], sum = 0;
    for (const r of rows) {
      const u = on ? clamp((p[0] - r.a[0]) / (r.b[0] - r.a[0]), 0, 1) : 0, k = r.id === near ? 1 : 0.55;
      r.sp[0].t = on ? reach * k * lerp(PW, PW * 0.65, u) : r.rest[0];
      r.sp[1].t = on ? reach * k * lerp(PW * 0.65, PW, u) : r.rest[1];
      if (on && r.id === near) { pick = [near, u > 0.5 ? 2 : 1]; sum = r.sp[0].t + r.sp[1].t; }
    }
    up.t = on ? LIFT * reach * (1 - 0.3 * clamp(Math.abs(p[0] - 200) / 180, 0, 1)) : 0;
    for (const r of rows) for (const d of r.doors) d.sil.classList.toggle("hi", r.id === pick[0] && d.k === pick[1]);
    read.textContent = on ? Math.round(sum * 7) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "hanokhouse",
  means: "A tiled hanok round its courtyard: the paper doors slide apart on the side the pointer is near, and the roof rises off its beams.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.95, 1],
  tour: [[108, 181], [136, 167], [270, 160], null],
  mount,
});
