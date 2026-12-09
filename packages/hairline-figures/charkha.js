/**
 * Box charkha: a folding spinning wheel on its open case, the big wheel on two
 * posts, a drive band to a small pulley and the spindle with its cop of cotton.
 * The pointer is how far the crank is turned: across the case the wheel spins
 * on a spring, the spokes and crank turn and the yarn draws out from the
 * spindle tip. At rest the crank sits tilted and the cop is bright. The slider
 * is how quickly the wheel follows (a stiffer or softer spring).
 *
 * The pattern: a continuous turn (one spring); the hit is a fixed screen band
 * taken from the rest pose, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], W = [-16, 0, 33], RW = 21, REST = 0.12;
function cyl(P, c, d, r, L, r1 = r, n = 28) {
  const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (off, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ring(-L / 2, r).concat(ring(L / 2, r1)))), crease: poly(dv > 0 ? ring(L / 2, r1 - 0.7) : ring(-L / 2, r - 0.7)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const ext = [[-44, -20, 0], [44, 20, 0], [44, -20, 0], [-44, 20, 0], [W[0], 0, W[2] + RW], [W[0] - RW, 0, W[2]], [W[0], 14, W[2] + 11], [75, 0, 34]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-44, -20, 44, 20, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 9));
  const post = (y0, y1) => { const [r, i] = rings(W[0] - 3, y0, W[0] + 3, y1, 1.2, 0.5); put(solid(g), prism(P, front, r, i, 9, W[2] + 2)); };
  post(-9, -5);
  mk("path", { class: "nf", d: seg(P(W[0], 0, W[2] + RW - 1), P(27, 0, 18.5)) + seg(P(W[0], 0, W[2] - RW + 1), P(27, 0, 13.5)) }, g);
  put(solid(g), cyl(P, W, [0, 1, 0], RW, 5));
  const spokes = mk("path", { class: "nf lo" }, g);
  put(solid(g), cyl(P, W, [0, 1, 0], 3, 7));
  post(5, 9);
  const arm = mk("path", { class: "nf sil" }, g);
  const knob = solid(g);
  const [sr, si] = rings(26, -3, 30, 3, 1, 0.5);
  put(solid(g), prism(P, front, sr, si, 9, 14));
  put(solid(g), cyl(P, [36, 0, 16], [1, 0, 0], 0.9, 18));
  put(solid(g), cyl(P, [27.5, 0, 16], [1, 0, 0], 2.6, 3));
  const cop = solid(g);
  put(cop, cyl(P, [37, 0, 16], [1, 0, 0], 3.4, 8, 1.6));
  const yarn = mk("path", { class: "nf" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const th = 0.5 + s * Math.PI * 3;
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = th + (i * Math.PI) / 3, c = Math.cos(a), z = Math.sin(a);
      d += seg(P(W[0] + 4 * c, 2.6, W[2] + 4 * z), P(W[0] + (RW - 2) * c, 2.6, W[2] + (RW - 2) * z));
    }
    spokes.setAttribute("d", d);
    const kx = W[0] + 10 * Math.cos(th), kz = W[2] + 10 * Math.sin(th);
    arm.setAttribute("d", seg(P(W[0], 10, W[2]), P(kx, 10, kz)));
    put(knob, cyl(P, [kx, 13, kz], [0, 1, 0], 1.6, 6));
    const L = 8 + 22 * s;
    yarn.setAttribute("d", seg(P(45, 0, 16), P(45 + L, 0, 16 + L * 0.6)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((q) => P(...q)), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    cop.sil.classList.toggle("hi", !on);
    arm.classList.toggle("hi", on);
    knob.sil.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(lerp(40, 160, over))} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
      over = inside ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "charkha",
  means: "A box charkha: across the case the wheel turns, the crank goes round and the spindle draws out cotton yarn.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 80], [200, 170], [280, 200], null],
  mount,
});
