/**
 * Sewing bird: a clamp-on sewing bird, a small metal bird on a post over a
 * C-clamp with its thumbscrew. Its tail and upper beak are one lever through
 * the body: pressing the tail opens the beak to take the cloth. The nearer
 * the pointer comes to the tail, the harder it presses and the wider the beak
 * opens, on a spring. At rest the beak is just shut, bright. The slider is
 * how far the lever can travel.
 *
 * The pattern: one continuous answer (spring) from a fixed rest point.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = (-30 * Math.PI) / 180, ca = Math.cos(A), sa = Math.sin(A);
const W = (u, v, z) => [u * ca - v * sa, u * sa + v * ca, z];
const rot = (ring) => ring.map((q) => ({ ...q, u: q.u * ca - q.v * sa, v: q.u * sa + q.v * ca, nu: q.nu * ca - q.nv * sa, nv: q.nu * sa + q.nv * ca }));
const PIV = [8, 63], REST = 2;
const TAIL = fillet([[-10, 59], [-10, 64], [-30, 71], [-37, 69], [-34, 62], [-26, 58.5]], [1, 1, 3, 2.5, 2, 1], 4);
const UPPER = fillet([[17, 65.6], [17, 69.5], [23, 69], [30, 66.4], [29.5, 65.6]], [0.5, 1.5, 2, 0.8, 0.5], 3);
const LOWER = fillet([[17, 61.5], [17, 65.2], [28.5, 65.2], [27, 63.8]], [0.5, 0.5, 0.6, 1], 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxTh = value;
  const C = Cam(45, 0.5, 2.75);
  const ext = [];
  for (const u of [-38, 30]) for (const v of [-8, 8]) for (const z of [-12, 79, 44]) ext.push(W(u, v, z));
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = (u0, v0, u1, v1, r, b, z0, z1) => { const [ri, ii] = rings(u0, v0, u1, v1, r, b); put(solid(g), prism(P, front, rot(ri), rot(ii), z0, z1)); };
  const disc = (u, v, r, n = 24) => rot(circ(r, n).map((q) => ({ ...q, u: q.u + u, v: q.v + v })));
  const cyl = (u, r, z0, z1, b = 0.8) => put(solid(g), prism(P, front, disc(u, 0, r), disc(u, 0, r - b), z0, z1));
  function plate(pts, h, el) {
    const near = pts.map(([u, z]) => P(...W(u, h, z))), far = pts.map(([u, z]) => P(...W(u, -h, z)));
    el.sil.setAttribute("d", poly(hull(near.concat(far))));
    el.cr.setAttribute("d", poly(near));
  }
  const plateEl = () => { const grp = mk("g", {}, g); return { sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) }; };
  function ellipsoid(cu, cz, a, b, c) {
    const pts = [];
    for (let i = -6; i <= 6; i++) {
      const t = (i / 6) * (Math.PI / 2);
      circ(1, 28).forEach((q) => pts.push(P(...W(cu + a * Math.cos(t) * q.u, b * Math.cos(t) * q.v, cz + c * Math.sin(t)))));
    }
    return poly(hull(pts));
  }

  // the clamp: thumb nut and screw under the jaw, the jaw, the pad, the top jaw and the spine
  cyl(-4, 5, -12, -9, 1.4);
  cyl(-4, 1.8, -9, 1, 0.6);
  box(-8, -6, 16, 6, 2.5, 1, 0, 5);
  cyl(-4, 1.8, 5, 19, 0.6);
  cyl(-4, 4.2, 19, 21.5, 1.2);
  box(-18, -6, 16, 6, 2.5, 1, 30, 36);
  box(10, -6, 17, 6, 2, 1, 4, 30);
  // the post and its collar
  cyl(2, 2.6, 36, 50, 0.8);
  cyl(2, 4, 36, 39, 1.2);

  const tail = plateEl();
  const body = mk("path", { class: "sil", d: ellipsoid(0, 56, 17, 6.5, 8.5) }, g);
  const wing = [];
  for (let i = 0; i <= 10; i++) { const u = -11 + i * 2, zz = 57 + 3.5 * Math.sin((i / 10) * Math.PI); wing.push(P(...W(u, 6.6 * Math.sqrt(Math.max(0, 1 - (u / 17) ** 2 - ((zz - 56) / 8.5) ** 2)) + 0.2, zz))); }
  mk("path", { class: "nf lo", d: "M" + wing.map((p) => p.join(",")).join("L") }, g);
  plate(LOWER, 1.4, plateEl());
  const upper = plateEl();
  const head = mk("path", { class: "sil", d: ellipsoid(15, 66, 6.2, 5.2, 6) }, g);
  const eye = mk("circle", { class: "dot off", r: 1.4 }, g);
  const ep = P(...W(18, 4.6, 67.5));
  eye.setAttribute("cx", ep[0]); eye.setAttribute("cy", ep[1]);

  const lever = (pts, th) => {
    const c = Math.cos(th), s = Math.sin(th);
    return pts.map(([u, z]) => { const du = u - PIV[0], dz = z - PIV[1]; return [PIV[0] + du * c - dz * s, PIV[1] + du * s + dz * c]; });
  };
  const th = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const r = (deg * Math.PI) / 180;
    plate(lever(TAIL, r), 1.2, tail);
    plate(lever(UPPER, r), 1.4, upper);
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  // the hit: screen distance from the tail's rest point, inside the figure's rest box
  const tp = P(...W(-30, 0, 66)), box2 = ext.map((p) => P(...p));
  const xs = box2.map((p) => p[0]), ys = box2.map((p) => p[1]);
  function press([sx, sy]) {
    if (sx < Math.min(...xs) || sx > Math.max(...xs) || sy < Math.min(...ys) || sy > Math.max(...ys)) return -1;
    return Math.max(0.12, clamp(1.25 - Math.hypot(sx - tp[0], sy - tp[1]) / 90, 0, 1));
  }
  let act = -2;
  function setPress(f) {
    if (f === act) return;
    act = f;
    th.t = f < 0 ? REST : REST + (maxTh - REST) * f;
    const gap = (0.4 + 21 * Math.sin((th.t * Math.PI) / 180)) * 1.6;
    tail.sil.classList.toggle("hi", f >= 0);
    upper.sil.classList.toggle("hi", f < 0);
    read.textContent = f < 0 ? "rest" : Math.round(gap) + " mm";
    B.wake();
  }
  setPress(-1);
  bag.add(pointer(stage, { move: (p) => setPress(press(p)), leave: () => setPress(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxTh = v; if (act >= 0) { const f = act; act = -2; setPress(f); } }, destroy: bag.dispose };
}

hairline({
  name: "sewingbird",
  means: "A clamp-on sewing bird: pressing toward its tail lever opens the beak that grips the cloth, wider the nearer you press.",
  rules: [1, 3, 5, 8],
  range: [14, 24, 32],
  tour: [[250, 93], [211, 112], [131, 77], null],
  mount,
});
