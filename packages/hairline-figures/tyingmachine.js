/**
 * Parcel tying machine: a table with a parcel on it, already crossed with
 * twine, and above it a gantry: a post, a beam, a shaft and the twine arm,
 * whose dropper swings round the parcel. The arm turns on its spring to the
 * pointer's side of the parcel, and the read-out gives its angle. At rest the
 * arm waits at the front corner, bright. The slider is how quickly the arm
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the table's top plane, which never moves. The dropper's group moves in
 * front of or behind the parcel as it goes round.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 38, TZ = 22, PZ = 38, RA = 32, AZ = 54, REST = 0.55;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T, -T, 0], [T, T, 0], [T, -T, 0], [-T, T, 0], [-36, 0, 78], [RA, RA * 0.2, AZ], [-RA, 0, AZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-T, -T, T, T, 6, 2);
  put(solid(g), prism(P, front, tr, ti, 0, TZ));
  put(solid(g), prism(P, front, disc(-34, 0, 3.2), disc(-34, 0, 2.4), TZ, 74));
  const back = mk("g", {}, g);
  // the parcel, crossed with twine both ways over its top
  const parcel = mk("g", {}, g);
  const [pr, pi] = rings(-17, -12, 17, 12, 2, 1);
  put(solid(parcel), prism(P, front, pr, pi, TZ, PZ));
  mk("path", { class: "nf lo", d: seg(P(-17, 0, PZ), P(17, 0, PZ)) + seg(P(0, -12, PZ), P(0, 12, PZ)) + seg(P(17, 0, PZ), P(17, 0, TZ)) + seg(P(0, 12, PZ), P(0, 12, TZ)) }, parcel);
  const fore = mk("g", {}, g);
  const drop = solid(fore), eye = solid(fore);
  const arm = solid(g);
  put(solid(g), prism(P, front, disc(0, 0, 3.6), disc(0, 0, 2.8), AZ - 2, AZ + 3));
  put(solid(g), prism(P, front, disc(0, 0, 2), null, AZ + 3, 72));
  const [br, bi] = rings(-38, -3, 3, 3, 2.5, 0.9);
  put(solid(g), prism(P, front, br, bi, 72, 77));
  const ARM = rings(0, -2, RA + 2, 2, 1.8, 0.6);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, side = null;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const x = RA * Math.cos(a), y = RA * Math.sin(a);
    put(arm, prism(P, front, turn(ARM[0], a), turn(ARM[1], a), AZ - 1, AZ + 1.6));
    put(drop, prism(P, front, disc(x, y, 1.6, 16), null, TZ + 6, AZ - 1));
    put(eye, prism(P, front, disc(x, y, 3, 20), disc(x, y, 2.2, 20), TZ + 3, TZ + 6));
    const s = Math.cos(a) + Math.sin(a) > 0;
    if (s !== side) { side = s; if (s) parcel.after(fore); else back.after(fore); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(w) {
    const a = w ? Math.atan2(w[1], w[0]) : REST;
    sp.t = sp.t + wrap(a - sp.t);
    for (const s of [arm, drop, eye]) s.sil.classList.toggle("hi", true);
    read.textContent = w ? Math.round(((a * 180) / Math.PI + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], TZ), d = Math.hypot(x, y); aim(d > 6 && d < 90 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tyingmachine",
  means: "A parcel tying machine: its twine arm swings round the parcel to the pointer's side, and the read-out gives the arm's angle.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[113, 184], [200, 250], [300, 215], null],
  mount,
});
