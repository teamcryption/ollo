/**
 * Tube tester: a case with a meter in its lid, two knobs, and a valve standing
 * in the socket. The pointer over the lid is the test: the nearer it comes to
 * the valve, the stronger the reading, and the meter's needle swings to it on
 * a spring. The needle is the one bright mark; at rest it sits low on the scale.
 * The slider is how quickly the needle follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the lid's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 24, TX = 22, TY = 8, PV = [-18, -2], NL = 17, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-44, -30, 0], [44, 30, 0], [44, -30, 0], [-44, 30, 0], [TX, TY, 58]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-44, -30, 44, 30, 8, 1.4);
  const kase = solid(g);
  put(kase, prism(P, front, cr, ci, 0, TOP));
  // the meter in the lid: its window, an arc of ticks round the needle's pivot
  const at = (a, r) => P(PV[0] + r * Math.sin(a), PV[1] - r * Math.cos(a), TOP);
  const ang = (p) => ((lerp(-55, 55, p / 100)) * Math.PI) / 180;
  let scale = poly(ringAt(P, rrect(-40, -26, 4, 3, 4, 6), TOP));
  const arc = [];
  for (let q = 0; q <= 20; q++) arc.push(at(ang(q * 5), 20));
  scale += open(arc);
  for (let q = 0; q <= 10; q++) scale += seg(at(ang(q * 10), 20), at(ang(q * 10), q % 5 ? 21.6 : 23));
  mk("path", { class: "nf lo", d: scale }, kase.g);
  const needle = mk("path", { class: "nf hi" }, g);
  // two knobs, then the socket and the valve
  const knob = (x, y, r, z0, z1) => { const [o, i] = rings(x - r, y - r, x + r, y + r, r, 0.8); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  [[22, -18], [36, -10]].forEach(([x, y]) => { const s = knob(x, y, 4.5, TOP, TOP + 5); mk("path", { class: "nf lo", d: seg(P(x, y, TOP + 5), P(x + 3, y - 1.5, TOP + 5)) }, s.g); });
  knob(TX, TY, 9, TOP, TOP + 3);
  const ring = (r, z) => ringAt(P, rrect(TX - r, TY - r, TX + r, TY + r, r, 6), z);
  const valve = solid(g);
  valve.sil.setAttribute("d", poly(hull(ring(6.5, TOP + 3).concat(ring(6.5, 48), ring(4.2, 54), ring(1.2, 57)))));
  const side = [0.707, -0.707];
  const pl = (w, z) => P(TX + w * side[0], TY + w * side[1], z);
  valve.cr.setAttribute("d", poly([pl(-3.5, 32), pl(3.5, 32), pl(3.5, 45), pl(-3.5, 45)]) + seg(pl(0, 27), pl(0, 32)) + open(ring(6.5, 30).slice(0, 13)));
  valve.cr.setAttribute("class", "nf lo");

  const n = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(p) {
    const v = Math.round(p * 20) / 20;
    if (v === last) return;
    last = v;
    const a = ang(v), tip = at(a, NL), b = at(a + Math.PI, 3);
    needle.setAttribute("d", seg(b, tip) + poly([0, 1, 2, 3, 4, 5].map((q) => P(PV[0] + 1.4 * Math.cos(q * 1.047), PV[1] + 1.4 * Math.sin(q * 1.047), TOP))));
  }
  const B = register(stage, (dt) => { const m = stepS(n, dt); draw(n.x); return m; });
  bag.add(B.unregister);

  function test(xy) {
    n.t = xy ? clamp(100 - Math.hypot(xy[0] - TX, xy[1] - TY) * 1.25, 6, 100) : REST;
    read.textContent = xy ? Math.round(n.t) + "%" : "rest";
    B.wake();
  }
  test(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, TOP); test(Math.abs(x) > 52 || Math.abs(y) > 38 ? null : [x, y]); },
    leave: () => test(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { n.k = 100 * v; n.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tubetester",
  means: "A tube tester: the nearer the pointer comes to the valve in its socket, the further the meter's needle swings.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[182, 95], [218, 141], [226, 181], null],
  mount,
});
