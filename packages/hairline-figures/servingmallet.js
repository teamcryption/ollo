/**
 * Serving mallet: a rope rigged taut between two posts, served along part of
 * its length with tight turns of marline, and the serving mallet riding it, a
 * grooved head with a long handle. The pointer is where along the rope the
 * serving has reached: the mallet follows on a spring, turning round the rope
 * as it goes, laying turns behind it. At rest the rope is half served, the
 * mallet bright. The slider is the pitch of the turns.
 *
 * The pattern: a continuous position (terrain's spring, on one number); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -50, X1 = 46, RX = 60, ZR = 16, R = 4.5, REST = -6, HL_ = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pitch = 2.6 * value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-RX, -6, 0], [RX, 6, 0], [-RX, 6, 0], [RX, -6, 0], [0, -HL_ - 4, ZR], [0, HL_ + 4, ZR], [0, 0, ZR + HL_ + 4], [0, 0, ZR - 10]], 200, 166);
  const P = proj(C);
  const ring = (c, d, r, n = 24) => {
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u);
    u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const cyl = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n); return { sil: poly(hull(ring(a, e, r).concat(ring(b, e, r)))), cap: poly(ring(b, e, r)) }; };
  const g = mk("g", {}, svg);
  const front = facing(C);
  const post = (x, par) => { const [r, i] = rings(x - 4, -4, x + 4, 4, 1.6, 0.7); put(solid(par), prism(P, front, r, i, 0, ZR + 7)); };
  const postFar = mk("g", {}, g);
  const handleBack = mk("g", {}, g);
  const rope = cyl([-RX + 2, 0, ZR], [RX - 2, 0, ZR], R);
  mk("path", { class: "sil", d: rope.sil }, g);
  const served = mk("path", { class: "sil" }, g), turns = mk("path", { class: "nf lo" }, g);
  const head = mk("path", { class: "sil" }, g), headCap = mk("path", { class: "nf lo" }, g);
  const handleFront = mk("g", {}, g);
  const handle = mk("path", { class: "sil" }, handleFront);
  const postNear = mk("g", {}, g);
  post(-RX + 4, postFar); post(RX - 4, postNear);
  const sp = spring(REST);
  let last = NaN, lastPitch = NaN, over = null, behind = null;

  function draw() {
    const xs = sp.x;
    if (Math.abs(xs - last) < 1e-3 && pitch === lastPitch) return;
    last = xs; lastPitch = pitch;
    const s = cyl([X0, 0, ZR], [xs - 5, 0, ZR], R + 0.9);
    served.setAttribute("d", s.sil);
    let d = "";
    for (let x = X0 + pitch / 2; x < xs - 5; x += pitch) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const t = -0.7 + (i / 10) * Math.PI; pts.push(P(x, (R + 0.9) * Math.cos(t), ZR + (R + 0.9) * Math.sin(t))); }
      d += open(pts);
    }
    turns.setAttribute("d", d);
    const h = cyl([xs - 5, 0, ZR], [xs + 5, 0, ZR], R + 4);
    head.setAttribute("d", h.sil); headCap.setAttribute("d", h.cap);
    const th = ((xs - X0) / pitch) * 0.35 + 0.9, dir = [0, Math.cos(th), Math.sin(th)];
    const c = cyl([xs, dir[1] * (R + 3), ZR + dir[2] * (R + 3)], [xs, dir[1] * HL_, ZR + dir[2] * HL_], 1.8);
    handle.setAttribute("d", c.sil);
    const back = dir[1] + 1.2 * dir[2] < 0;
    if (back !== behind) { behind = back; (back ? handleBack : handleFront).appendChild(handle); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : over;
    head.classList.toggle("hi", true); handle.classList.toggle("hi", true);
    read.textContent = over === null ? "rest" : Math.round((over - 5 - X0) / pitch) + " t";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZR);
      over = Math.abs(y) > 36 || Math.abs(x) > RX + 16 ? null : clamp(x, -36, X1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { pitch = 2.6 * v; last = NaN; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "servingmallet",
  means: "Serving mallet: the pointer drives the mallet along the rope, turning round it and laying tight turns behind.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[129, 115], [200, 150], [271, 186], null],
  mount,
});
