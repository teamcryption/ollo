/**
 * Spinning reel: a round gearbox hung from its foot, a rotor cup and a line
 * spool pointing forward along the rod, a wire bail hooped round the spool
 * and a crank on the side with its knob. The pointer is how far to wind:
 * the bail flips over in the first half turn and the crank turns round on a
 * spring. At rest the bail is closed and the crank knob is bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous reach (terrain's spring); the hit is on the
 * ground plane under the reel, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 24, RB = 13, WB = 6, HX = 14, HY = 13, REACH = 26, TMAX = 3;

/** A ring of world points round an axis ("x" or "y") through c. */
function disc(c, ax, r, n, a0 = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = a0 + (i / n) * Math.PI * 2, u = r * Math.cos(t), v = r * Math.sin(t);
    out.push(ax === "y" ? [c[0] + u, c[1], c[2] + v] : [c[0], c[1] + u, c[2] + v]);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.9);
  fit(C, [[-RB, -HY, ZC - RB], [42, 0, ZC - 10], [-17, 0, 50], [17, 0, 50], [0, 22, ZC - 16], [HX + 26, HY, ZC]], 200, 160);
  const P = proj(C), front = facing(C), pp = (a) => a.map((q) => P(...q));
  const cyl = (s, c0, c1, ax, r, cr) => {
    s.sil.setAttribute("d", poly(hull(pp(disc(c0, ax, r, 36)).concat(pp(disc(c1, ax, r, 36))))));
    s.cr.setAttribute("d", cr ? poly(pp(disc(c1, ax, cr, 30))) : "");
  };
  const g = mk("g", {}, svg);

  // the foot and its stem, then the gearbox
  const [fr, fi] = rings(-17, -3.5, 17, 3.5, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 46, 49));
  const [sr, si] = rings(-4, -2.5, 3, 2.5, 1.5, 0.6);
  put(solid(g), prism(P, front, sr, si, ZC + 6, 46));
  cyl(solid(g), [0, -WB, ZC], [0, WB, ZC], "y", RB, RB - 2);
  const farBail = mk("path", { class: "nf" }, g);
  // the rotor cup, the spool with its lip, the drag knob
  cyl(solid(g), [10, 0, ZC], [21, 0, ZC], "x", 10, 8.5);
  const spool = solid(g);
  cyl(spool, [21, 0, ZC], [33, 0, ZC], "x", 8, 0);
  mk("path", { class: "nf lo", d: poly(pp(disc([25, 0, ZC], "x", 8, 30))) + poly(pp(disc([29, 0, ZC], "x", 8, 30))) }, spool.g);
  cyl(solid(g), [33, 0, ZC], [35, 0, ZC], "x", 9.5, 7.5);
  cyl(solid(g), [35, 0, ZC], [39, 0, ZC], "x", 4, 2.5);
  const nearBail = mk("path", { class: "nf" }, g);
  const arm = solid(g), knob = solid(g);

  const tw = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = tw.x;
    if (t === last) return;
    last = t;
    // the bail: a hoop hinged on the rotor across y, flipping from under to over
    const phi = rad(lerp(-55, 60, clamp(t / 0.5, 0, 1))), far = [], near = [];
    for (let i = 0; i <= 32; i++) {
      const s = (i / 32) * Math.PI, f = REACH * Math.sin(s);
      const q = P(HX + f * Math.cos(phi), HY * Math.cos(s), ZC + f * Math.sin(phi));
      (i >= 16 ? far : near).push(q);
      if (i === 16) near.push(q);
    }
    farBail.setAttribute("d", open(far));
    nearBail.setAttribute("d", open(near));
    // the crank: an arm on the side of the gearbox and its knob
    const a = rad(40) - t * Math.PI * 2, kx = 15 * Math.cos(a), kz = ZC + 15 * Math.sin(a);
    const ends = pp(disc([0, WB + 2, ZC], "y", 2.6, 16)).concat(pp(disc([kx, WB + 2, kz], "y", 2.6, 16)));
    arm.sil.setAttribute("d", poly(hull(ends.concat(pp(disc([0, WB + 4, ZC], "y", 2.6, 16))))));
    cyl(knob, [kx, WB + 3, kz], [kx, WB + 11, kz], "y", 3, 1.8);
  }

  const B = register(stage, (dt) => { const m = stepS(tw, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const on = over != null;
    tw.t = on ? over : 0;
    knob.sil.classList.toggle("hi", !on);
    farBail.classList.toggle("hi", on);
    nearBail.classList.toggle("hi", on);
    read.textContent = on ? over.toFixed(1) + " turns" : "rest";
    B.wake();
  }
  // the hit: the pointer on the ground under the reel; its x is how far to wind
  function aim([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    return x < -40 || x > 90 || Math.abs(y) > 60 ? null : Math.round(clamp((x + 15) / 60, 0, 1) * TMAX * 10) / 10;
  }
  bag.add(pointer(stage, { move: (p) => { over = aim(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { tw.k = 100 * v; tw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "spinningreel",
  means: "A spinning reel: the wire bail flips over the spool and the crank turns round, as far as the pointer winds it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 250], [228, 278], [275, 300], null],
  mount,
});
