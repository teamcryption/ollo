/**
 * Light vessel: an anchored lightship, a beamy hull with a deckhouse aft, a
 * lantern tower amidships with its gallery, and the anchor cable falling from
 * the bow. The pointer is where the light should go: the beam swings round
 * to it on a spring, in the lantern's own plane. The beam is the bright mark,
 * at rest lying out over the bow. The slider is how quickly it swings.
 *
 * The pattern: a continuous aim (spotlights); the hit is the fixed plane at
 * the lantern's height, so the beam points at the pointer on screen.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LZ = 52.5, LB = 60, HALF = 0.2, REST = [0.9, 0.44];

/** A ship's waterplane: an ellipse drawn to a point at the bow (+x), with outward normals. */
function ship(A, B, n = 64) {
  const pt = (t) => { const c = Math.cos(t), s = Math.sin(t); return [A * c, B * s * (1 - 0.5 * Math.max(0, c) ** 2)]; };
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, [u, v] = pt(t), a = pt(t - 0.01), b = pt(t + 0.01);
    const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1;
    return { u, v, nu: dv / l, nv: -du / l };
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-64, -16, 0], [64, 16, 0], [-64, 16, 0], [64, -16, 0], [86, 8, -18], [0, 0, 60], [LB, 0, LZ], [-LB, 0, LZ], [0, LB, LZ], [0, -LB, LZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the hull: its deck wider than its keel, so the hull of two rings, and one crease inside the deck edge
  const foot = ship(50, 9), deck = ship(64, 16), inner = ship(62, 14.2);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, deck, 14)))), crease: open(ringAt(P, run(inner, front), 14)) });
  mk("path", { class: "nf dash", d: open([P(58, 0, 9), P(70, 2, 2), P(79, 5, -8), P(86, 8, -18)]) }, g);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, ri, ii, z0, z1)); };
  box(-48, -9, -26, 9, 3, 1, 14, 24);
  box(-36, -2, -32, 2, 2, 0.5, 24, 32);
  const tower = mk("g", {}, g);
  const tbox = (r, b, z0, z1) => { const [ri, ii] = rings(-r, -r, r, r, r, b); put(solid(tower), prism(P, front, ri, ii, z0, z1)); };
  tbox(2.6, 0.6, 14, 46);
  tbox(8, 1.2, 46, 48);
  tbox(5.2, 1, 48, 57);
  tbox(6.2, 1, 57, 59);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(rings(-5.2, -5.2, 5.2, 5.2, 5.2, 0)[0], front), LZ)) }, tower);

  const beam = mk("path", { class: "nf hi" }, g);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", behind = null, over = null;

  function draw() {
    const key = tx.x.toFixed(3) + "," + ty.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = Math.atan2(ty.x, tx.x), pts = [P(Math.cos(a) * 6, Math.sin(a) * 6, LZ)];
    for (let i = 0; i <= 8; i++) { const t = a - HALF + (2 * HALF * i) / 8; pts.push(P(Math.cos(t) * LB, Math.sin(t) * LB, LZ)); }
    beam.setAttribute("d", poly(pts));
    const far = Math.cos(a) + Math.sin(a) < 0;
    if (far !== behind) { behind = far; if (far) g.insertBefore(beam, tower); else g.appendChild(beam); }
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    const deg = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
    read.textContent = over ? String(deg).padStart(3, "0") + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], LZ), r = Math.hypot(x, y);
      if (r > 150) over = null; else if (r > 4) over = [x / r, y / r];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * clamp(v, 0.2, 2); tx.c = ty.c = 18 * Math.sqrt(clamp(v, 0.2, 2)); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lightvessel",
  means: "An anchored lightship: the lantern's beam swings round on a spring to point where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[101, 101], [158, 44], [200, 150], null],
  mount,
});
