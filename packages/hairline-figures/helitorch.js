/**
 * Helitorch: a slung fuel drum with two rolling hoops, four sling cables up
 * to a lifting ring, a pump housing under it and a long boom with a downturned
 * nozzle that drips burning gel. The pointer is where the fire should fall:
 * the boom swings round to point at it on a spring, and the farther it is,
 * the longer the flame and the drops under the nozzle. At rest the boom points
 * out to the left, its flame bright. The slider is how quickly the boom
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the ground plane, which never moves. The boom moves behind the drum when it
 * points away.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 12, Z0 = 28, Z1 = 56, BOOM = 34, BZ = 20, HOOK = 76;
const V = [0.612, 0.612, 0.5];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function tube(P, a, b, r0, r1, n = 20) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d) || 1; d = d.map((x) => x / L);
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  const A = ring(a, r0), B = ring(b, r1), toB = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0;
  return { sil: poly(hull(A.concat(B))), end: poly(toB ? B : A) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-40, -40, 0], [40, 40, -4], [40, -40, 0], [-40, 40, 0], [0, 0, HOOK + 8]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const back = mk("g", {}, g), body = mk("g", {}, g), fore = mk("g", {}, g);
  // the drum: rolling hoops, the bung on its lid, slung from a lifting ring
  put(solid(body), prism(P, front, ...rings(-8, -8, 8, 8, 3, 1), 18, Z0));
  put(solid(body), prism(P, front, circ(R, 48), circ(R - 1.2, 48), Z0, Z1));
  const hoop = (z) => { return open(run(circ(R, 48), front).map((q) => P(q.u, q.v, z))); };
  mk("path", { class: "nf lo", d: hoop(37) + hoop(47) + poly(circ(2, 16).map((q) => P(q.u + 5, q.v - 3, Z1))) }, body);
  const sl = [45, 135, 225, 315].map((a) => seg(P((R - 1) * Math.cos(rad(a)), (R - 1) * Math.sin(rad(a)), Z1), P(0, 0, HOOK)));
  mk("path", { class: "nf", d: sl.join("") + seg(P(0, 0, HOOK + 4), P(0, 0, HOOK + 8)) }, body);
  mk("path", { class: "sil", d: tube(P, [0, -2, HOOK + 2], [0, 2, HOOK + 2], 2.4, 2.4).sil }, body);

  const arm = mk("g", {}, fore);
  const boom = mk("path", { class: "sil" }, arm), noz = mk("path", { class: "sil" }, arm);
  const flame = mk("path", { class: "sil hi" }, arm), core = mk("path", { class: "nf lo" }, arm), drops = mk("path", { class: "nf sil hi" }, arm);
  const ang = spring(rad(100), { k: 100 * value, c: 18 * Math.sqrt(value) }), len = spring(0.45, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", side = 1;

  const blob = (cx, cy, r) => Array.from({ length: 14 }, (_, i) => [cx + r * Math.cos(i * 0.449), cy + r * Math.sin(i * 0.449)]);
  function draw() {
    const key = ang.x.toFixed(4) + len.x.toFixed(4);
    if (key === last) return;
    last = key;
    const a = ang.x, f = len.x, ex = BOOM * Math.cos(a), ey = BOOM * Math.sin(a);
    const far = Math.cos(a - Math.PI / 4) < 0 ? -1 : 1;
    if (far !== side) { side = far; (far < 0 ? back : fore).appendChild(arm); }
    boom.setAttribute("d", tube(P, [0, 0, BZ], [ex, ey, BZ - 2], 1.8, 1.4).sil);
    noz.setAttribute("d", tube(P, [ex, ey, BZ - 1], [ex * 1.04, ey * 1.04, BZ - 7], 2.2, 1.4, 16).sil);
    const [tx, ty] = P(ex * 1.04, ey * 1.04, BZ - 7), L = 16 + 30 * f, rb = 5 + 3 * f;
    flame.setAttribute("d", poly(hull([[tx, ty + 1]].concat(blob(tx, ty + L - rb, rb)))));
    core.setAttribute("d", poly(hull([[tx, ty + L * 0.45]].concat(blob(tx, ty + L - rb, rb * 0.45)))));
    drops.setAttribute("d", poly(blob(tx, ty + L + 7, 2.4)) + poly(blob(tx, ty + L + 14 + 8 * f, 1.9)));
  }
  side = 1;
  const B = register(stage, (dt) => { const m = stepS(ang, dt), n = stepS(len, dt); draw(); return m || n; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false, ta = rad(100), tl = 0.45;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 110 && r > 4) { on = true; ta = Math.atan2(y, x); tl = clamp((r - 10) / 70, 0, 1); }
    }
    ang.t = ang.x + wrap(ta - ang.x);
    len.t = tl;
    read.textContent = on ? Math.round(20 + tl * 80) + " l/min" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = len.k = 100 * v; ang.c = len.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "helitorch",
  means: "A slung helitorch drum: the boom swings to point at the pointer and drips a longer flame the farther it reaches.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 230], [290, 225], [205, 290], null],
  mount,
});
