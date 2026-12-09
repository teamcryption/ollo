/**
 * Tempering machine: a benchtop chocolate temperer, a rounded body with a
 * control panel on its front, two posts holding a flared bowl on a pivot.
 * The pointer tilts the bowl forward on a spring, the further toward the
 * front the further it tips, and past a point it pours. At rest the bowl
 * leans a little and the panel's display is bright. The slider is how far
 * the bowl may tip.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is
 * on the plane of the body's top, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 48, Y1 = 32, H = 24, CX = 24, CY = 14, BZ = H + 6, PZ = H + 14, RB = 9, RT = 13, BH = 15, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tmax = value;
  const C = Cam(45, 0.5, 3.5);
  // a point of the bowl, tipped by a degrees about the pivot line (along x)
  const tip = (x, y, z, a) => {
    const dy = y - CY, dz = z - PZ, c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return [x, CY + dy * c + dz * s, PZ - dy * s + dz * c];
  };
  const ring = (r, z, a) => Array.from({ length: 36 }, (_, i) => {
    const t = (i / 36) * Math.PI * 2;
    return tip(CX + r * Math.cos(t), CY + r * Math.sin(t), z, a);
  });
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], ...ring(RT, BZ + BH, 0), ...ring(RT, BZ + BH, 55)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the body, and on its front face the display and two knobs
  const [br, bi] = rings(0, 0, X1, Y1, 7, 1.2);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, H));
  const face = (pts) => fillet(pts.map(([x, z]) => [x, z]), [1.2, 1.2, 1.2, 1.2], 3).map(([x, z]) => P(x, Y1, z));
  const display = mk("path", { class: "nf hi", d: poly(face([[8, 9], [22, 9], [22, 16], [8, 16]])) }, body.g);
  const knob = (x) => poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + 2.6 * Math.cos(t), Y1, 12.5 + 2.6 * Math.sin(t)); }));
  mk("path", { class: "nf lo", d: knob(31) + knob(40) + seg(P(8, Y1, 5), P(40, Y1, 5)) }, body.g);

  // the posts: the far one behind the bowl, the near one in front of it
  const post = (x) => { const [r, i] = rings(x - 1.8, CY - 2.5, x + 1.8, CY + 2.5, 1.2, 0.5); const s = solid(g); put(s, prism(P, front, r, i, H, PZ + 1.5)); return s; };
  post(CX - RT - 2.5);
  const bowl = solid(g), rim = mk("path", { class: "nf lo" }, bowl.g), level = mk("path", { class: "nf lo" }, bowl.g);
  const stream = mk("path", { class: "nf lo" }, g);
  post(CX + RT + 2.5);

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const lo = ring(RB, BZ, a), hiR = ring(RT, BZ + BH, a);
    bowl.sil.setAttribute("d", poly(hull(lo.concat(hiR).map((p) => P(...p)))));
    rim.setAttribute("d", poly(ring(RT - 1.3, BZ + BH, a).map((p) => P(...p))));
    level.setAttribute("d", poly(ring(RT - 3.5, BZ + BH - 4, a).map((p) => P(...p))));
    const lip = tip(CX, CY + RT, BZ + BH, a), on = a > 24;
    stream.setAttribute("d", on ? seg(P(...lip), P(lip[0], lip[1], H)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  let act = null;
  function set(t) {
    act = t;
    ang.t = t == null ? REST : REST + t * (tmax - REST);
    display.classList.toggle("hi", t == null);
    bowl.sil.classList.toggle("hi", t != null);
    read.textContent = t == null ? "rest" : (45 - 14 * t).toFixed(1) + "°C";
    B.wake();
  }
  // the hit: the pointer on the plane of the body's top; nearer the front tips further
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H);
    if (x < -16 || x > X1 + 16 || y < -24 || y > Y1 + 24) return null;
    return clamp((y + 10) / (Y1 + 14), 0, 1);
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tmax = v; if (act != null) set(act); }, destroy: bag.dispose };
}

hairline({
  name: "temperingmachine",
  means: "A chocolate temperer: the pointer tips its bowl forward on a pivot until it pours, and reads the temper temperature.",
  rules: [1, 3, 5, 8],
  range: [25, 42, 55],
  tour: [[264, 120], [165, 169], [141, 182], null],
  mount,
});
