/**
 * Gyropalette: a square cage of bottles, necks up, standing on a pivot post
 * over a square base. The pointer is where the cage should lean: it turns to
 * face the pointer and tilts toward it, more the farther out the pointer is,
 * both on springs, the bottle necks riding round with it. At rest it stands
 * turned and a little tipped, bright. The slider is the most it may tilt.
 *
 * The pattern: a continuous aim on an angle; the hit is a fixed plane.
 */
const {
  Cam, clamp, fit, facing, flatDot, hull, open, place, poly, prism, proj, rad, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, circ,
} = HL;

const W = 24, Z0 = 34, Z1 = 70, ZC = 32, MZ = 52, RT = rad(20), RL = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = rad(value);
  const C = Cam(45, 0.5, 2.3);
  const ext = [];
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; ext.push([40 * Math.cos(t), 40 * Math.sin(t), 22], [40 * Math.cos(t), 40 * Math.sin(t), 84]); }
  fit(C, ext.concat([[-36, -36, 0], [36, 36, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-36, -36, 36, 36, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, circ(5, 20), circ(3.8, 20), 4, ZC));
  const cage = mk("path", { class: "sil hi" }, g), band = mk("path", { class: "nf lo" }, g), crease = mk("path", { class: "nf lo" }, g);
  const necks = [];
  for (const u of [-15, -5, 5, 15]) for (const v of [-15, -5, 5, 15]) necks.push({ u, v, el: flatDot(g, C, 2.6, "dot m") });
  const ring = rrect(-W, -W, W, W, 5, 4), inner = rrect(-W + 2, -W + 2, W - 2, W - 2, 3, 4);

  const a = spring(RT), t = spring(RL);
  let last = "", over = false;
  function draw() {
    const key = a.x.toFixed(3) + t.x.toFixed(3);
    if (key === last) return;
    last = key;
    const c = Math.cos(a.x), s = Math.sin(a.x), tl = t.x * maxT, ct = Math.cos(tl), st = Math.sin(tl);
    // turn about z, then tip toward +x' (the facing direction) about the pivot
    const T = (u, v, z) => { const dz = z - ZC, u2 = u * ct + dz * st; return P(u2 * c - v * s, u2 * s + v * c, ZC + dz * ct - u * st); };
    const R = (rg, z) => rg.map((q) => T(q.u, q.v, z));
    cage.setAttribute("d", poly(hull(R(ring, Z0).concat(R(ring, Z1)))));
    const rot = (rg) => rg.map((q) => ({ ...q, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    crease.setAttribute("d", open(R(run(rot(inner), front), Z1)));
    band.setAttribute("d", open(R(run(rot(ring), front), MZ)));
    for (const n of necks) place(n.el, T(n.u, n.v, Z1));
    const deg = Math.round(((a.x * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m1 = stepS(a, dt), m2 = stepS(t, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function aim(ang, lean) { let d = ang - a.t; d = Math.atan2(Math.sin(d), Math.cos(d)); a.t += d; t.t = lean; last = ""; B.wake(); }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, MZ), r = Math.hypot(x, y);
      over = r < 90;
      if (over) aim(Math.atan2(y, x), clamp((r - 6) / 50, 0, 1)); else aim(RT, RL);
    },
    leave: () => { over = false; aim(RT, RL); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { maxT = rad(v); last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "gyropalette",
  means: "A gyropalette's bottle cage on its pivot: it turns to face the pointer and tilts toward it, farther out tipping more.",
  rules: [1, 3, 5, 8],
  range: [6, 18, 24],
  tour: [[200, 136], [102, 90], [200, 237], null],
  mount,
});
