/**
 * Magneto: three horseshoe magnets standing on a base, an armature running
 * through their poles, a crank on its near end and a spark gap of two posts
 * on the base. The nearer the pointer comes, the faster the crank turns the
 * armature, on a spring; past a few turns a second a spark jumps the gap. At
 * rest the crank stands still and bright. The slider is the top speed.
 *
 * The pattern: a continuous speed (spring) from the pointer's distance on the
 * ground plane, which never moves; the turn runs only while the speed is up.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 20, XS = [-16, 0, 16], HT = 3.5, MAXS = 3;
const U = (() => {
  const o = [[20, 6]], arc = (r, a0, a1) => { for (let i = 0; i <= 10; i++) { const a = a0 + ((a1 - a0) * i) / 10; o.push([r * Math.cos(a), 38 + r * Math.sin(a)]); } };
  arc(20, 0, Math.PI); o.push([-20, 6], [-9, 6]); arc(9, Math.PI, 0); o.push([9, 6]);
  return o;
})();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-30, -26, 0], [48, 32, 0], [48, -26, 0], [-30, 32, 0], [0, 0, 60], [44, 14, 34]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ringX = (x, r, a0 = 0, cy = 0, cz = AZ, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });
  const arm = (x0, x1) => mk("path", { d: poly(hull(ringX(x0, 7).concat(ringX(x1, 7)))), class: "sil" }, g);
  const [br, bi] = rings(-30, -26, 48, 32, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));

  // armature pieces interleaved with the magnets, far to near
  let x = -28;
  for (const xc of XS) {
    arm(x, xc - HT);
    const bf = U.map(([y, z]) => P(xc - HT, y, z)), ff = U.map(([y, z]) => P(xc + HT, y, z));
    mk("path", { d: poly(bf), class: "lo" }, g);
    mk("path", { d: bf.map((_, i) => poly([bf[i], bf[(i + 1) % bf.length], ff[(i + 1) % ff.length], ff[i]])).join(""), class: "fo" }, g);
    arm(xc - HT, xc + HT);
    mk("path", { d: poly(ff), class: "sil" }, g);
    x = xc + HT;
  }
  arm(x, 30);
  mk("path", { d: poly(ringX(30, 7)), class: "nf lo" }, g);
  mk("path", { d: poly(hull(ringX(30, 2.2).concat(ringX(36, 2.2)))), class: "sil" }, g);
  // the spark gap: two posts on the near edge of the base
  const post = (px) => mk("path", { d: poly(hull(ringZ(px, 26, 1.8, 6).concat(ringZ(px, 26, 1.8, 14)))), class: "sil" }, g);
  function ringZ(cx, cy, r, z) { return Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * Math.PI; return P(cx + r * Math.cos(t), cy + r * Math.sin(t), z); }); }
  post(2);
  const spark = mk("path", { class: "nf hi" }, g);
  post(16);
  const crankArm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const spd = spring(0);
  let th = 0.6, lastTh = NaN, sparkOn = null, over = false;
  function draw() {
    if (th !== lastTh) {
      lastTh = th;
      const cy = 13 * Math.cos(th), cz = AZ + 13 * Math.sin(th);
      crankArm.setAttribute("d", poly(hull(ringX(36, 2.6).concat(ringX(36, 2.6, 0, cy, cz), ringX(38.5, 2.6).concat(ringX(38.5, 2.6, 0, cy, cz))))));
      knob.setAttribute("d", poly(hull(ringX(38.5, 2.4, 0, cy, cz).concat(ringX(46, 2.4, 0, cy, cz)))));
    }
    const on = over && spd.x > 1.2;
    if (on !== sparkOn) {
      sparkOn = on;
      const zz = [];
      for (let i = 0; i <= 6; i++) zz.push(P(3.8 + (i * 10.4) / 6, 26, 13 + (i % 2 ? 1.8 : -1.2) * (i > 0 && i < 6 ? 1 : 0)));
      spark.setAttribute("d", on ? open(zz) : "");
      knob.classList.toggle("hi", !on);
    }
  }
  const B = register(stage, (dt) => {
    const m = stepS(spd, dt);
    if (spd.x > 0.002) th = (th + spd.x * dt * 2 * Math.PI) % (2 * Math.PI);
    draw();
    return m || spd.x > 0.002;
  });
  bag.add(B.unregister);

  function retarget(p) {
    over = false;
    if (p) {
      const [px, py] = unproj(C, p[0], p[1], 0), d = Math.hypot(px - 8, py);
      if (d < 110) { over = true; spd.t = MAXS * top * clamp(1 - (d - 15) / 80, 0.1, 1); }
    }
    if (!over) spd.t = 0;
    read.textContent = over ? `${Math.round(spd.t * 60)} rpm` : "rest";
    sparkOn = null;
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "magneto",
  means: "A hand magneto: the crank spins the armature between horseshoe magnets faster as the pointer nears, and a spark jumps.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[203, 145], [150, 205], [240, 178], null],
  mount,
});
