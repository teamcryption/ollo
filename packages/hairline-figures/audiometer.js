/**
 * Audiometer: a small sound-proof hearing booth on a plinth, a window on one
 * side and a door on the other. The pointer stands where the door should
 * point: it swings open toward it on a spring, showing the chair inside with
 * headphones hung on its back. At rest the door stands half open and the
 * headphones are bright. The slider is how far the door may swing.
 *
 * The pattern: a continuous aim (spotlights), hit on the ground plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 70, Y1 = 56, H = 80, XH = 28, W = 28, ZB = 3, ZT = 62, REST = 96, T = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-4, -4, 0], [X1 + 4, -4, 0], [-4, Y1 + 4, 0], [X1 + 4, Y1 + 4, 0], [0, 0, H], [X1, 0, H], [XH - 22, Y1 + W, 0], [XH + W, Y1 + W, 0], [XH - 22, Y1 + 18, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-4, -4, X1 + 4, Y1 + 4, 5, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  const [kr, ki] = rings(0, 0, X1, Y1, 6, 2);
  put(solid(g), prism(P, front, kr, ki, ZB, H));
  const face = (pts) => poly(fillet(pts, pts.map(() => 2.5)));
  // the window on the +x side: frame and pane
  mk("path", { d: face([P(X1, 12, 34), P(X1, 44, 34), P(X1, 44, 62), P(X1, 12, 62)]) }, g);
  mk("path", { class: "lo nf", d: face([P(X1, 15, 37), P(X1, 41, 37), P(X1, 41, 59), P(X1, 15, 59)]) }, g);
  // a vent on the roof
  mk("path", { class: "lo nf", d: face([P(14, 14, H), P(30, 14, H), P(30, 26, H), P(14, 26, H)]) }, g);
  // the doorway, and the chair seen through it
  mk("path", { d: face([P(XH, Y1, ZB), P(XH + W, Y1, ZB), P(XH + W, Y1, ZT), P(XH, Y1, ZT)]) }, g);
  const [cr, ci] = rings(XH + 3, Y1 - 17, XH + 14, Y1 - 14, 1.2, 0.6);
  put(solid(g), prism(P, front, cr, ci, ZB, 32));
  const [sr, si] = rings(XH + 3, Y1 - 14, XH + 14, Y1 - 4, 2, 1);
  put(solid(g), prism(P, front, sr, si, ZB, 15));
  const band = [], cx = XH + 8.5, cy = Y1 - 16;
  for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; band.push(P(cx + 6 * Math.cos(t), cy, 30 + 6 * Math.sin(t))); }
  const cup = (x) => { const r = []; for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; r.push(P(x, cy + 2.6 * Math.cos(t), 29 + 3 * Math.sin(t))); } return poly(r); };
  const phones = [mk("path", { class: "nf", d: open(band) }, g), mk("path", { d: cup(cx - 6) }, g), mk("path", { d: cup(cx + 6) }, g)];
  // the door: a thick plate swinging round its hinge
  const door = mk("path", { class: "sil" }, g), edge = mk("path", { class: "lo nf" }, g), knob = mk("path", { class: "nf" }, g);
  const ang = spring(REST);
  let last = NaN, over = false;

  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const a = rad(ang.x), d = [Math.cos(a), Math.sin(a)], n = [-Math.sin(a), Math.cos(a)];
    const at = (t, s, z) => P(XH + d[0] * W * t + n[0] * T * s, Y1 + 0.4 + d[1] * W * t + n[1] * T * s, z);
    const pts = [];
    for (const t of [0, 1]) for (const s of [0, 1]) for (const z of [ZB, ZT]) pts.push(at(t, s, z));
    const h = hull(pts);
    door.setAttribute("d", poly(fillet(h, h.map(() => 1.5))));
    const e0 = [at(0, 0, ZT), at(1, 0, ZT)], e1 = [at(0, 1, ZT), at(1, 1, ZT)];
    edge.setAttribute("d", open(e0[0][1] + e0[1][1] > e1[0][1] + e1[1][1] ? e0 : e1));
    knob.setAttribute("d", seg(at(0.86, 1.6, 30), at(0.86, 1.6, 36)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(a) {
    over = a !== null;
    ang.t = over ? a : REST;
    door.classList.toggle("hi", over);
    phones.forEach((p) => p.classList.toggle("hi", !over));
    read.textContent = over ? Math.round(10 + (a / 140) * 90) + " dB" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - XH, dy = y - Y1;
      if (dy < -6 || Math.hypot(dx, dy) > 120) return retarget(null);
      retarget(clamp(Math.atan2(dy, dx) * 180 / Math.PI, 0, maxA));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "audiometer",
  means: "A sound-proof hearing booth: its door swings open toward the pointer, showing the chair and headphones inside.",
  rules: [1, 3, 5, 8],
  range: [70, 115, 140],
  tour: [[180, 272], [104, 243], [211, 270], null],
  mount,
});
