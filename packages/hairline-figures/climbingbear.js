/**
 * Climbing bear: a flat wooden bear cut-out, arms raised, threaded on two
 * cords that hang from a wooden bar and end in two pull toggles. The pointer
 * is how high the bear climbs: it walks up its cords toward the pointer's
 * height on a spring, rocking side to side as it goes. At rest the bear sits
 * low, leaning a little, and the bar it climbs toward is bright. The slider
 * is how quickly it follows.
 *
 * The pattern: a continuous value (a spring on one height); the hit is the
 * pointer's screen height along the toy's fixed vertical line.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 28, ZMAX = 78, BAR = 104, HX = 10, LX = 21, LZ = 4, Q = Math.SQRT1_2;
// the bear: circles (u, z, r) around its middle
const PARTS = [[0, -1, 8.5], [0, -6, 7.5], [0, 13, 7], [-5.6, 19, 2.8], [5.6, 19, 2.8], [-7.5, 6, 3.2], [7.5, 6, 3.2],
  [-9.6, 11.5, 2.8], [9.6, 11.5, 2.8], [-5, -12.5, 3.6], [5, -12.5, 3.6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  // the toy stands in the plane that faces the camera: u along (1, -1), n toward the viewer
  const W = (u, z, n = 0) => [(u + n) * Q, (-u + n) * Q, z];
  const turn = (ring) => ring.map((q) => ({ u: (q.u + q.v) * Q, v: (-q.u + q.v) * Q, nu: (q.nu + q.nv) * Q, nv: (-q.nu + q.nv) * Q }));
  const C = Cam(45, 0.5, 2.8);
  fit(C, [W(-LX - 5, 0), W(LX + 5, 0), W(0, BAR + 9)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bar, with the loop it hangs by
  const loop = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (i / 20); loop.push(P(...W(3.2 * Math.cos(a), BAR + 5 + 3.2 * Math.sin(a)))); }
  mk("path", { class: "nf", d: "M" + loop.map((p) => p.join(",")).join("L") }, g);
  const bar = solid(g);
  put(bar, prism(P, front, turn(rrect(-15, -2.2, 15, 2.2, 2, 4)), turn(rrect(-14.2, -1.4, 14.2, 1.4, 1.4, 4)), BAR, BAR + 4.4));
  const cords = mk("path", { class: "nf" }, g);
  const backFace = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil" }, g), snout = mk("path", { class: "nf lo" }, g);
  // the pull toggles at the cords' ends
  for (const s of [-1, 1]) put(solid(g), prism(P, front, turn(rrect(s * LX - 4, -1.8, s * LX + 4, 1.8, 1.8, 4)), turn(rrect(s * LX - 3.3, -1.1, s * LX + 3.3, 1.1, 1.1, 4)), LZ - 3, LZ + 0.6));

  function outline(zb, tilt, n) {
    const c = Math.cos(tilt), s = Math.sin(tilt), pts = [];
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * Math.PI * 2, du = Math.cos(a), dz = Math.sin(a);
      let t = 0;
      for (const [u, z, r] of PARTS) {
        const b = du * u + dz * z, disc = r * r - (u * u + z * z - b * b);
        if (disc >= 0) t = Math.max(t, b + Math.sqrt(disc));
      }
      const u = du * t, z = dz * t;
      pts.push(P(...W(u * c - z * s, zb + u * s + z * c, n)));
    }
    return pts;
  }
  const at = (zb, tilt, u, z) => [u * Math.cos(tilt) - z * Math.sin(tilt), zb + u * Math.sin(tilt) + z * Math.cos(tilt)];

  const zb = spring(Z0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const tilt = 0.12 * Math.sin((h - Z0) * 0.32 + 0.7);
    backFace.setAttribute("d", poly(outline(h, tilt, -1.6)));
    face.setAttribute("d", poly(outline(h, tilt, 1.6)));
    const sn = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, [u, z] = at(h, tilt, 2.6 * Math.cos(a), 10.5 + 2 * Math.sin(a)); sn.push(P(...W(u, z, 1.6))); }
    snout.setAttribute("d", poly(sn));
    let d = "";
    for (const s of [-1, 1]) {
      const [pu, pz] = at(h, tilt, s * 9.6, 11.5);
      d += "M" + [P(...W(s * HX, BAR)), P(...W(pu, pz)), P(...W(s * LX, LZ + 0.6))].map((p) => p.join(",")).join("L");
    }
    cords.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(zb, dt); draw(zb.x); return m; });
  bag.add(B.unregister);

  const sx0 = P(0, 0, 0)[0], sy0 = P(0, 0, 0)[1], perZ = sy0 - P(0, 0, 1)[1];
  function aim(p) {
    const on = !!p && Math.abs(p[0] - sx0) < 75;
    zb.t = on ? clamp((sy0 - p[1]) / perZ, Z0, ZMAX) : Z0;
    bar.sil.classList.toggle("hi", !on);
    face.classList.toggle("hi", on);
    read.textContent = on ? Math.round((zb.t - Z0) * 0.8) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { zb.k = 100 * v; zb.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "climbingbear",
  means: "A climbing bear toy: the wooden bear walks up its two cords toward the pointer's height, rocking as it climbs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 158], [200, 80], [200, 230], null],
  mount,
});
