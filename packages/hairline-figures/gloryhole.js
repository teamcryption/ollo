/**
 * Glory hole: a glass reheating furnace, a barrel lying on two cradles over a
 * base plate, a flue on its back and a round opening on its front end. A
 * blowpipe with a gather of glass on its tip waits at the mouth. The pointer
 * is where the gaffer's hands are: the pipe slides in toward the hole as the
 * pointer comes closer, on a spring, and once the gather is inside the hole's
 * inner ring glows. At rest the gather sits just outside and the rim is
 * bright. The slider is how deep the pipe may go.
 *
 * The pattern: a continuous slide (a spring on one depth); the hit is the
 * pointer on the fixed plane through the furnace's axis.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -34, X1 = 28, ZA = 42, R = 24, BULGE = 3, L = 84, PR = 1.5, GR = 6, REST = -9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxD = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[X0 - 6, -24, 0], [X0 - 6, 24, 0], [X1 + 4, 24, 0], [X1 + 4, -24, 0], [X0, 0, ZA + R + 10], [X1 - REST + L, 0, ZA + 3], [X1 - REST + L, 0, ZA - 3]], 200, 168);
  const P = proj(C), front = (q) => q.nu + q.nv > -0.2;
  const g = mk("g", {}, svg);

  /** A ring of n points round the axis through c along unit d, radius r. */
  function ring(c, d, r, n = 20) {
    let u = [d[1], -d[0], 0];
    const un = Math.hypot(...u);
    u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  const X = [1, 0, 0], Z = [0, 0, 1];
  const along = (list, n) => poly(hull(list.flatMap(([x, r]) => ring([x, 0, ZA], X, r, n))));

  // the stand: a base plate and two cradles, far to near
  const [br, bi] = rings(X0 - 6, -22, X1 + 4, 22, 6, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  for (const xc of [X0 + 12, X1 - 12]) {
    const [cr, ci] = rings(xc - 5, -15, xc + 5, 15, 3, 1);
    put(solid(g), prism(P, front, cr, ci, 4, ZA - 12));
  }
  // the barrel: hull of its two ends and its bulging middle; the front face, its rim and the glow
  const barrel = solid(g);
  barrel.sil.setAttribute("d", along([[X0, R], [(X0 + X1) / 2 - 8, R + BULGE], [(X0 + X1) / 2 + 8, R + BULGE], [X1, R]], 48));
  const face = [X1, 0, ZA];
  barrel.cr.setAttribute("d", poly(ring(face, X, R - 1.8, 48)));
  const rim = mk("path", { class: "nf hi", d: poly(ring(face, X, 10, 32)) }, g);
  const glow = mk("path", { class: "nf lo", d: poly(ring(face, X, 6.5, 24)) }, g);
  mk("path", { class: "sil", d: poly(hull(ring([X0 + 12, 0, ZA + R - 2], Z, 4).concat(ring([X0 + 12, 0, ZA + R + 9], Z, 4)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring([X0 + 12, 0, ZA + R + 9], Z, 2.6)) }, g);

  // the blowpipe and its gather: only what is outside the face is drawn
  const pipe = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g), gather = mk("path", { class: "sil" }, g);
  const dep = spring(REST);
  let last = NaN, hot = null;
  function draw() {
    const d = Math.round(dep.x * 100) / 100;
    if (d === last) return;
    last = d;
    const tip = X1 - d, end = tip + L;
    pipe.setAttribute("d", along([[Math.max(X1, tip), PR], [end - 14, PR]], 14));
    grip.setAttribute("d", along([[end - 16, PR + 0.9], [end, PR + 0.9]], 14));
    const prof = [];
    for (let i = 0; i <= 8; i++) {
      const th = (i / 8) * Math.PI, x = tip + GR * (1 - Math.cos(th)) * 0.9;
      prof.push([Math.max(X1, x), Math.max(PR, GR * Math.sin(th))]);
    }
    gather.setAttribute("d", along(prof, 20));
    const h = d > 2;
    if (h !== hot) { hot = h; glow.setAttribute("class", h ? "nf hi" : "nf lo"); }
  }

  const B = register(stage, (dt) => { const m = stepS(dep, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the plane through the axis; the grip follows it along x
  let over = null;
  function retarget() {
    dep.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.max(0, Math.round(over * 4)) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZA);
      over = Math.abs(y) > 46 || x < X0 || x > X1 + L + 30 ? null : clamp(X1 + L - 8 - x, REST, maxD);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  rim.classList.add("hi");
  return { set: (v) => { maxD = v; if (over !== null) over = clamp(over, REST, v); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "gloryhole",
  means: "A glory hole furnace: a blowpipe slides into the round opening as the pointer comes closer, and the hole glows.",
  rules: [1, 3, 5, 8],
  range: [16, 40, 56],
  tour: [[320, 232], [262, 204], [236, 190], null],
  mount,
});
