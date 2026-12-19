/**
 * Darkroom tent: a field darkroom, a rounded box of cloth walls under a
 * sloped roof, two arm sleeves on its side and a light-tight door flap on its
 * front. The pointer coming near lifts the flap: it swings up on its top hem,
 * higher the closer the pointer is, on a spring. At rest the flap hangs a
 * little ajar, bright. The slider is how far the flap can lift.
 *
 * The pattern: one continuous value from distance (terrain's falloff, clamped);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 26, Y1 = 22, ZW = 36, ZR = 58, HZ = 30, REST = 12;
const DOOR = fillet([[-12, 3], [12, 3], [12, HZ - 1], [-12, HZ - 1]], [1.5, 1.5, 5, 5], 4);
const FLAP = fillet([[-13.5, 1.5], [13.5, 1.5], [13.5, HZ], [-13.5, HZ]], [2, 2, 6, 6], 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-X1, -Y1, 0], [X1, Y1, 0], [-X1, Y1, 0], [X1, -Y1, 0], [0, 0, ZR], [X1 + HZ, 0, HZ], [0, Y1 + 12, 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // walls, then the roof, tapering to a smaller top
  const [wr, wi] = rings(-X1, -Y1, X1, Y1, 6, 1.4);
  const walls = solid(g);
  put(walls, prism(P, front, wr, wi, 0, ZW));
  const foot = rrect(-X1, -Y1, X1, Y1, 6, 12), top = rrect(-9, -5, 9, 5, 3, 12), inner = rrect(-7.8, -3.8, 7.8, 3.8, 1.8, 12);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZW).concat(ringAt(P, top, ZR)))), crease: open(ringAt(P, run(inner, front), ZR)) });
  // the door's opening and its zip seam on the front wall, behind the flap
  mk("path", { class: "nf lo", d: poly(DOOR.map(([y, z]) => P(X1, y, z))) + seg(P(X1, 0, 3), P(X1, 0, HZ - 1)) }, g);

  // two arm sleeves on the left wall, far one first
  for (const x of [-11, 11]) {
    const cyl = (y, r) => circ(r, 20).map((q) => P(x + q.u, y, 19 + q.v));
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(cyl(Y1, 5).concat(cyl(Y1 + 11, 4.4)))));
    s.cr.setAttribute("d", poly(cyl(Y1 + 11, 4.4)) + open(cyl(Y1 + 8, 4.6).filter((p, i) => i > 9)));
    s.cr.setAttribute("class", "nf lo");
  }

  // the flap: a thin plate hinged on its top hem, lifting outward
  const flap = solid(g);
  flap.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    const k = Math.round(a * 10) / 10;
    if (k === last) return;
    last = k;
    const t = rad(a), s = Math.sin(t), c = Math.cos(t);
    const at = (y, z, d) => P(X1 + 0.6 + (HZ - z) * s + d * c, y, HZ - (HZ - z) * c + d * s);
    const f0 = FLAP.map(([y, z]) => at(y, z, 0)), f1 = FLAP.map(([y, z]) => at(y, z, 1.2));
    flap.sil.setAttribute("d", poly(hull(f0.concat(f1))));
    flap.cr.setAttribute("d", poly(f1) + seg(at(-11, 6, 1.2), at(11, 6, 1.2)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, its distance to the foot of the door
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), d = Math.hypot(x - (X1 + 14), y);
    return d > 120 ? null : clamp(1 - (d - 8) / 90, 0, 1);
  }
  function setTarget(f) {
    sp.t = f == null ? REST : Math.max(REST, f * maxA);
    read.textContent = f == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => setTarget(hit(p)), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  setTarget(null);
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "darkroomtent",
  means: "A field darkroom tent: its light-tight door flap lifts on its hem as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [30, 75, 90],
  tour: [[170, 210], [240, 235], [280, 250], null],
  mount,
});
