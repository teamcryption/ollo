/**
 * Racing pit stop: a single-seater race car stopped in its pit box, nose,
 * cockpit and rear wing on a low tub, with a crew member and a wheel gun at
 * each of its four wheels. The pointer picks the wheel nearest it on the
 * ground: that wheel slides off its hub toward the crew, the others follow a
 * little, staggered round the car. At rest the near rear wheel is half off,
 * bright. The slider is the stagger.
 *
 * The pattern: one of a few, picked by the ground point (terrain); the
 * wheels test their resting hubs, never the pose on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 8, WX = [22, 22, -24, -24], WS = [-1, 1, -1, 1], HUB = 13, OUT = 17, FAV = 3;
const NAMES = ["FL", "FR", "RL", "RR"], TIMES = ["2.1s", "2.0s", "2.3s", "1.9s"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-54, -42, -3], [52, 42, -3], [52, -42, -3], [-54, 42, -3], [-44, 0, 22], [0, -40, 20]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the pit box: a slab with its box lines and the stop marks
  const [sr, si] = rings(-54, -42, 52, 42, 6, 2);
  const slab = solid(g);
  put(slab, prism(P, front, sr, si, -3, 0));
  mk("path", { class: "nf lo", d: open([P(-48, -34, 0), P(46, -34, 0), P(46, 34, 0), P(-48, 34, 0)]) + seg(P(34, -24, 0), P(34, 24, 0)) }, slab.g);

  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7, parent = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const crew = (x, y, side) => {
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(ringAt(P, circ(3.2, 12).map((p) => ({ ...p, u: p.u + x, v: p.v + y })), 0).concat(ringAt(P, circ(3.2, 12).map((p) => ({ ...p, u: p.u + x, v: p.v + y })), 13)))));
    s.cr.setAttribute("d", open(ringAt(P, circ(2.4, 12).map((p) => ({ ...p, u: p.u + x, v: p.v + y })), 13)));
    const h = solid(g), hr = circ(2.6, 12).map((p) => ({ ...p, u: p.u + x, v: p.v + y }));
    h.sil.setAttribute("d", poly(hull(ringAt(P, hr, 14).concat(ringAt(P, hr, 19)))));
    // the wheel gun: a short barrel from the hands toward the hub
    mk("path", { class: "nf", d: seg(P(x, y, 8), P(x + (x > 0 ? -7 : 7), y - side * 2, 8)) + seg(P(x + (x > 0 ? -7 : 7), y - side * 2, 8), P(x + (x > 0 ? -7 : 7), y - side * 2, 5)) }, g);
  };

  // a wheel: a cylinder whose axis runs along y, with its hub ring on the outer face
  const wheels = WX.map((x, k) => { const el = solid(g); el.g.remove(); return { k, x, s: WS[k], el, hub: mk("path", { class: "nf lo" }, el.g), y: tween(k === FAV ? 5 : 0), last: NaN }; });
  function drawWheel(w, o) {
    if (o === w.last) return;
    w.last = o;
    const yc = w.s * (HUB + o), y0 = yc - 3.5, y1 = yc + 3.5, ring = (y, r) => { const p = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; p.push(P(w.x + r * Math.cos(a), y, R + r * Math.sin(a))); } return p; };
    w.el.sil.setAttribute("d", poly(hull(ring(y0, R).concat(ring(y1, R)))));
    const face = w.s > 0 ? y1 : y0;
    w.el.cr.setAttribute("d", poly(ring(face, R - 1.4)));
    w.hub.setAttribute("d", poly(ring(face, 2.6)));
  }

  // far side first: crew, wheels, then the car, then the near side
  crew(WX[0] + 14, -31, -1); crew(WX[2] - 14, -31, -1);
  g.appendChild(wheels[0].el.g); g.appendChild(wheels[2].el.g);
  box(-46, -13, -38, 13, 15, 17.5, 1, 0.5);
  mk("path", { class: "nf", d: seg(P(-42, -8, 6), P(-42, -8, 15)) + seg(P(-42, 8, 6), P(-42, 8, 15)) }, g);
  box(32, -15, 40, 15, 1, 3, 1, 0.5);
  const tubPts = fillet([[-44, -9], [14, -10], [40, -3], [40, 3], [14, 10], [-44, 9]], [3, 4, 2, 2, 4, 3], 4);
  const tub = solid(g);
  tub.sil.setAttribute("d", poly(hull(tubPts.map(([x, y]) => P(x, y, 3)).concat(tubPts.map(([x, y]) => P(x, y, 10))))));
  tub.cr.setAttribute("d", poly(tubPts.map(([x, y]) => P(x, y, 10))));
  const pod = box(-26, -8, 2, 8, 10, 14, 4, 1);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(-14, -4.5, -2, 4.5, 4, 1)[0], 14)) }, pod.g);
  box(-30, -4, -20, 4, 14, 20, 3, 1);
  g.appendChild(wheels[1].el.g); g.appendChild(wheels[3].el.g);
  crew(WX[1] + 14, 31, 1); crew(WX[3] - 14, 31, 1);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    wheels.forEach((w) => { drawWheel(w, tval(w.y, now)); if (!tdone(w.y, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the ground at hub height, nearest resting hub
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, R);
    let best = -1, bd = 20;
    wheels.forEach((w, k) => { const d = Math.hypot(x - w.x, y - w.s * (HUB + 2)); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  const ROUND = [0, 1, 3, 2];
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    wheels.forEach((w, k) => {
      const d = from < 0 ? 0 : Math.min(Math.abs(ROUND.indexOf(k) - ROUND.indexOf(from)), 4 - Math.abs(ROUND.indexOf(k) - ROUND.indexOf(from)));
      tset(w.y, a < 0 ? (k === FAV ? 5 : 0) : k === a ? OUT : clamp(3 - d, 1, 3), now, d * stag);
      w.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : NAMES[a] + " " + TIMES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "racingpit",
  means: "A race car in its pit box with a crew member at each wheel: the wheel under the pointer slides off, the others follow round the car.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[133, 145], [211, 172], [257, 157], null],
  mount,
});
