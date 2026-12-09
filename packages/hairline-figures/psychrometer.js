/**
 * Sling psychrometer: a turned handle standing on a foot, a swivel at its top,
 * and the flat frame holding two thermometers, one bulb dry and one in a wick,
 * that whirls round on the swivel. The pointer is where the air is read: the
 * frame swings round on a spring to point at it, the long way if it must. At
 * rest the frame points off to one side, the wet bulb bright. The read-out is
 * the humidity found there. The slider is how quickly the frame follows.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZH = 52, LEN = 66, REACH = 120, REST = 2.3;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  const ext = [];
  for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); ext.push([14 * c, 14 * s, 0], [(LEN + 6) * c, (LEN + 6) * s, ZH + 6]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(13, 48), circ(11.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(5, 32), circ(4, 32), 3, ZH - 8));
  put(solid(g), prism(P, front, circ(3, 24), null, ZH - 8, ZH));
  const frame = solid(g);
  const tubes = mk("path", { class: "nf lo" }, g);
  const dry = flatDot(g, C, 2.2, "dot off"), wet = flatDot(g, C, 2.6, "dot");
  put(solid(g), prism(P, front, circ(3.6, 24), circ(2.6, 24), ZH + 4, ZH + 6));
  const BODY = rings(-8, -6, LEN, 6, 5, 1.4);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = ang.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(frame, prism(P, front, turn(BODY[0], a), turn(BODY[1], a), ZH, ZH + 4));
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => P(u * c - v * s, u * s + v * c, ZH + 4);
    tubes.setAttribute("d", seg(at(6, -2.6), at(LEN - 8, -2.6)) + seg(at(6, 2.6), at(LEN - 8, 2.6)));
    place(dry, at(LEN - 6, -2.6));
    place(wet, at(LEN - 6, 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    ang.t = ang.t + wrap(aim - ang.t);
    frame.sil.classList.toggle("hi", !!over);
    wet.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(clamp(92 - Math.hypot(...over) * 0.5, 30, 92)) + "%" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZH), r = Math.hypot(x, y);
      over = r > REACH || r < 6 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "psychrometer",
  means: "A sling psychrometer on its handle: the thermometer frame whirls round on its swivel to point at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[256, 196], [130, 140], [260, 110], null],
  mount,
});
