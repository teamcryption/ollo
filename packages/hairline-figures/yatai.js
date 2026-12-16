/**
 * Yatai: a street food stall on two cart wheels, a counter box with a top
 * that overhangs, four posts, a hipped roof, noren curtains hung under its
 * front edge and a hinged awning flap on the eave. The nearer the pointer
 * comes to the counter's front, the higher the flap flips up, on a spring;
 * the read-out gives its angle. At rest the flap hangs level and the roof
 * is bright. The slider is how far the flap may open.
 *
 * The pattern: a continuous lift (terrain's spring, on one angle); the hit is
 * on the fixed plane of the counter top.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 64, Y1 = 30, CT = 34, RZ = 62, EY = 37, L = 17, REST = -6, UP = 62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-6, -6, 0], [72, -6, 0], [-6, EY + L, 0], [72, EY + L, 0], [-6, -6, 72], [72, EY + L, RZ + L + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // a cart wheel standing in the y–z plane: rim, hub, six spokes on the face we see
  function wheel(x) {
    const ring = (r, xx) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return P(xx, 15 + r * Math.cos(a), 13 + r * Math.sin(a)); });
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(ring(13, x).concat(ring(13, x + 3)))));
    let d = poly(ring(10.5, x + 3)) + poly(ring(2.2, x + 3));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; d += seg(P(x + 3, 15 + 2.2 * Math.cos(a), 13 + 2.2 * Math.sin(a)), P(x + 3, 15 + 10.5 * Math.cos(a), 13 + 10.5 * Math.sin(a))); }
    s.cr.setAttribute("d", d);
  }

  wheel(-5);
  const body = box(0, 0, X1, Y1, 3, 1.2, 8, CT - 2);
  mk("path", { class: "nf lo", d: seg(P(X1 / 2, Y1, 10), P(X1 / 2, Y1, CT - 4)) + seg(P(4, Y1, 20), P(X1 - 4, Y1, 20)) }, body.g);
  box(-3, -3, X1 + 3, Y1 + 4, 2.5, 1, CT - 2, CT);
  for (const [x, y] of [[1, 1], [X1 - 3, 1], [1, Y1 + 0.5], [X1 - 3, Y1 + 0.5]]) box(x, y, x + 2.4, y + 2.4, 1.1, 0.5, CT, RZ);
  // noren: four cloth panels hanging from the eave, in front of the posts
  
  for (let k = 0; k < 4; k++) {
    const x0 = 2 + k * 15.5, x1 = x0 + 14.5, y = EY - 2.5;
    mk("path", { class: "sil", d: poly([P(x0, y, RZ), P(x1, y, RZ), P(x1, y, RZ - 14 + (k % 2) * 1.5), P(x0, y, RZ - 14 + (k % 2) * 1.5)]) }, g);
  }
  // the roof: a hipped solid whose top is smaller than its eave
  const foot = rrect(-6, -6, X1 + 6, EY, 3, 14), top = rrect(8, 8, X1 - 8, Y1 - 6, 3, 14), inner = rrect(9.5, 9.5, X1 - 9.5, Y1 - 7.5, 2, 14);
  const roof = solid(g);
  put(roof, { sil: poly(hull(ringAt(P, foot, RZ).concat(ringAt(P, foot, RZ + 2.5), ringAt(P, top, RZ + 15)))), crease: open(ringAt(P, run(inner, front), RZ + 15)) + open(ringAt(P, run(foot, front), RZ + 2.5)) });

  const flap = solid(g);
  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), c = Math.cos(a), s = Math.sin(a), t = 1.3;
    const q = (x, o) => [[x, EY, RZ + 1], [x, EY + L * c - o * s, RZ + 1 + L * s + o * c]];
    const near = [...q(-6, 0), ...q(X1 + 6, 0)], far = [...q(-6, t), ...q(X1 + 6, t)];
    flap.sil.setAttribute("d", poly(hull(near.concat(far).map((p) => P(...p)))));
    flap.cr.setAttribute("d", seg(P(-6, EY + L * c, RZ + 1 + L * s), P(X1 + 6, EY + L * c, RZ + 1 + L * s)) + seg(P(-6, EY + L * c - t * s, RZ + 1 + L * s + t * c), P(X1 + 6, EY + L * c - t * s, RZ + 1 + L * s + t * c)));
  }
  draw(REST);
  wheel(X1 + 2);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the counter top's plane, which never moves; nearer the front opens it more
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CT);
    if (x < -14 || x > X1 + 14 || y < -14 || y > EY + 24) return -1;
    return clamp((y + 10) / (EY + 18), 0.1, 1);
  }

  let act = -2;
  function setActive(t) {
    if (t === act) return;
    act = t;
    const deg = t < 0 ? REST : Math.round(lerp(REST, UP, t * reach));
    sp.t = deg;
    flap.sil.classList.toggle("hi", t >= 0);
    roof.sil.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : deg + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const t = act; act = -2; setActive(t); }, destroy: bag.dispose };
}

hairline({
  name: "yatai",
  means: "A street food stall on cart wheels: the nearer the pointer comes to its counter, the higher the awning flap flips up.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1],
  tour: [[174, 181], [200, 150], [230, 200], null],
  mount,
});
