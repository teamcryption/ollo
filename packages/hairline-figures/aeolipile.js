/**
 * Aeolipile: Hero's steam engine, a round boiler on a base plate, two pivot
 * posts rising from its lid, and between them a sphere on a horizontal axle
 * with two bent jets on its equator. The pointer lets the steam out: the
 * further right across the boiler, the further the sphere spins round its
 * pivots, on a spring, the jets swinging in front of and behind it. At rest
 * the jets sit at an angle and the sphere is bright. The slider is top speed.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 18, ZB = 26, RS = 13, ZS = 52, PX = 16.5, REST = 0.35, JO = 11, JT = 8, H = Math.SQRT1_2;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the axle runs along (1, 1, 0) toward the viewer, so the jets turn in a plane that faces the eye
const W = (a, u, w) => [a * H + u * H, a * H - u * H, ZS + w];
const DEP = ([x, y, z]) => 0.612 * x + 0.612 * y + 0.5 * (z - ZS);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.0);
  const E = RS + JO + 2;
  const pts = [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], W(0, 0, E), W(0, E, 0), W(0, -E, 0), W(0, 0, -E)];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), PW = (a, u, w) => P(...W(a, u, w));
  const g = mk("g", {}, svg);
  const cyl = (x, y, r, b, z0, z1, n = 48) => put(solid(g), prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1));

  // base plate, boiler, lid
  cyl(0, 0, 24, 2, 0, 4, 56);
  cyl(0, 0, RB, 1.6, 4, ZB, 56);
  cyl(0, 0, RB + 1.5, 1.4, ZB, ZB + 3, 56);
  // far post and its pin, the jets behind, the sphere, the jets in front, near post
  cyl(-PX * H, -PX * H, 1.8, 0.6, ZB + 3, ZS + 3, 16);
  mk("path", { d: seg(PW(-PX, 0, 0), PW(-RS + 1, 0, 0)), class: "nf" }, g);
  const back = mk("g", {}, g);
  const ball = [];
  for (let k = -5; k <= 5; k++) { const a = (k / 5) * RS, r = Math.sqrt(RS * RS - a * a); for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; ball.push(PW(a, r * Math.cos(t), r * Math.sin(t))); } }
  const sphere = mk("path", { d: poly(hull(ball)), class: "sil hi" }, g);
  const meri = mk("path", { class: "nf lo" }, g), fore = mk("g", {}, g);
  mk("path", { d: seg(PW(RS - 1, 0, 0), PW(PX, 0, 0)), class: "nf" }, g);
  cyl(PX * H, PX * H, 1.8, 0.6, ZB + 3, ZS + 3, 16);
  const jets = [0, 1].map(() => mk("path", { class: "nf sil" }, back));

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    jets.forEach((j, k) => {
      const t = r + k * Math.PI, c = Math.cos(t), s = Math.sin(t);
      const at = (rr, tan) => W(0, rr * c - tan * s, rr * s + tan * c);
      const q = [at(RS - 0.5, 0), at(RS + JO - 1.5, 0), at(RS + JO, 1.5), at(RS + JO, JT)];
      j.setAttribute("d", open(q.map((p) => P(...p))));
      const par = DEP(q[2]) > 0 ? fore : back;
      if (j.parentNode !== par) par.appendChild(j);
    });
    // a meridian through the axle, turning with the sphere: its near half only
    const m3 = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, q = RS * Math.sin(a); return W(RS * Math.cos(a), q * Math.cos(r + 0.8), q * Math.sin(r + 0.8)); });
    const dep = m3.map(DEP), st = dep.findIndex((d, i) => d > 0 && dep[(i + 47) % 48] <= 0), half = [];
    for (let i = 0; i < 48 && dep[(st + i) % 48] > 0; i++) half.push(P(...m3[(st + i) % 48]));
    meri.setAttribute("d", open(half));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 15) / (X1 - X0 - 30), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * 3 * Math.PI;
    sphere.classList.add("hi");
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 10) * 10 + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "aeolipile",
  means: "Hero's aeolipile: the pointer lets the steam out and the sphere spins on its pivots, its two bent jets swinging round.",
  rules: [1, 3, 5, 8],
  range: [600, 1500, 3000],
  tour: [[140, 220], [200, 120], [262, 230], null],
  mount,
});
