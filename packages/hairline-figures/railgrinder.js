/**
 * Rail grinder: a cup grinding stone under its motor, held over a length of
 * rail by an arm from a post on the far side. The pointer says which side of
 * the rail head to dress: the head tilts toward it about the point where the
 * stone meets the rail, leaning further the further out the pointer goes. At
 * rest it leans a little to the near side, the stone bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous tilt on a spring (spotlights' rotated cylinder
 * hull); the hit is on the plane of the rail head, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 48, PW = 30, HEAD = 12, MAX = 30, REST = 12, POST = [-34, -14];

function cyl(P, c, d, a0, a1, r, b, n = 32) {
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((q) => q / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (o, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return { sil: poly(hull(ring(a0, r).concat(ring(a1, r)))), crease: poly(ring(a1, r - b)) };
}
function cap(P, a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
    for (const q of [a, b]) pts.push(P(q[0] + c, q[1] + s, q[2]), P(q[0] + c, q[1], q[2] + s), P(q[0], q[1] + c, q[2] + s));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-RX - 4, -PW, -5], [RX + 4, PW, -5], [RX + 4, -PW, -5], [-RX - 4, PW, -5], [0, -16, HEAD + 34], [0, 16, HEAD + 34]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-RX - 4, -PW, RX + 4, PW, 5, 2);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  // the post behind the rail, then the rail, bottom to top; the arm goes under the head
  const [pr, pi] = rings(POST[0] - 4, POST[1] - 4, POST[0] + 4, POST[1] + 4, 2.5, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, HEAD + 30));
  for (const [w, z0, z1, r, b] of [[7, 0, 2, 1.5, 0.6], [1.6, 2, 8, 0.8, 0.4], [3.5, 8, HEAD, 1.4, 0.8]]) {
    const [a, i] = rings(-RX, -w, RX, w, r, b);
    put(solid(g), prism(P, front, a, i, z0, z1));
  }
  const arm = mk("path", { class: "sil" }, g), stone = solid(g), motor = solid(g), top = solid(g);
  stone.sil.classList.add("hi");

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const a = Math.round(th.x * 100) / 100;
    if (a === last) return;
    last = a;
    const u = [0, Math.sin(rad(a)), Math.cos(rad(a))], c = [0, 0, HEAD + 0.4];
    put(stone, cyl(P, c, u, 0, 6, 10, 1.4));
    put(motor, cyl(P, c, u, 6, 26, 6.5, 1));
    put(top, cyl(P, c, u, 26, 29, 3.5, 0.8));
    const m = c.map((q, j) => q + u[j] * 22);
    arm.setAttribute("d", cap(P, [POST[0], POST[1], HEAD + 27], m, 1.8));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    th.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(over)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HEAD);
      over = Math.abs(x) < RX + 10 && Math.abs(y) < 60 ? clamp(y / 28, -1, 1) * MAX : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "railgrinder",
  means: "A cup grinding stone on its motor over a rail: the head tilts across the rail head toward the side the pointer is on.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[245, 134], [156, 179], [200, 157], null],
  mount,
});
