/**
 * Couscoussier: a bellied stew pot with two lugs, and the steamer basket
 * with its domed lid sitting on top. The pointer's height over the pot lifts
 * the basket on its spring, and the steam rising from the pot's mouth grows
 * into the gap. At rest the basket sits a little raised over a wisp of steam,
 * bright. The slider is how stiff the lift's spring is.
 *
 * The pattern: a continuous input on a spring; the hit is the pot's rest box
 * on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 30, L0 = 7, LMAX = 34, BH = 22;
const ring = (r, n = 48) => circ(r, n);
const lathe = (P, prof, z0) => { const pts = []; for (const [r, z] of prof) pts.push(...ringAt(P, ring(r), z0 + z)); return poly(hull(pts)); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, ZP + LMAX + BH + 14], [28, 28, ZP + LMAX + BH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const lug = (s) => put(solid(g), prism(P, front, ...rings(s * 27 - 4, -5, s * 27 + 4, 5, 2, 0.8), 20, 24));
  lug(-1);
  const pot = solid(g);
  put(pot, { sil: lathe(P, [[24, 0], [29, 8], [31, 16], [29, 25], [26, ZP]], 0), crease: open(ringAt(P, run(ring(29.5), front), 16)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, ring(24.5), ZP)) }, g);
  lug(1);
  const steam = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  const bg = mk("g", {}, g), basket = solid(bg), lid = solid(bg), knob = solid(bg);
  const lift = spring(L0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(lift.x - drawn) < 1e-3) return;
    drawn = lift.x;
    const z0 = ZP - 2 + lift.x, zt = z0 + BH;
    put(basket, { sil: lathe(P, [[21, 0], [23, 4], [26, BH]], z0), crease: open(ringAt(P, run(ring(24.2), front), z0 + 8)) });
    put(lid, { sil: lathe(P, [[26.5, 0], [24, 4], [17, 8], [6, 10]], zt), crease: open(ringAt(P, run(ring(25.5), front), zt + 1.5)) });
    put(knob, prism(P, front, ring(3, 20), ring(2, 20), zt + 9.5, zt + 13));
    const h = lift.x + 2;
    steam.forEach((s, i) => {
      const a = -0.9 + i * 0.9, x = 12 * Math.cos(a), y = 12 * Math.sin(a), pts = [];
      for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(P(x + 2.5 * Math.sin(t * 7 + i * 2), y, ZP + t * h)); }
      s.setAttribute("d", open(pts));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const yPot = P(0, 0, ZP)[1], yHi = P(0, 0, ZP + 60)[1], foot = P(0, 0, 0)[1], left = P(-36, 36, 0)[0], right = P(36, -36, 0)[0];
  let over = null;
  function retarget() {
    lift.t = over == null ? L0 : over;
    basket.sil.classList.add("hi");
    read.textContent = over == null ? "rest" : Math.round(over / 2) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx < left - 10 || sx > right + 10 || sy > foot + 40 ? null : lerp(12, LMAX, clamp((yPot - sy) / (yPot - yHi), 0, 1));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { lift.k = 100 * v; lift.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "couscoussier",
  means: "A couscoussier: the steamer basket lifts off the stew pot as the pointer rises, and the steam grows into the gap.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 155], [200, 71], [200, 20], null],
  mount,
});
