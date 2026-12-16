/**
 * Slapstick: two long slats joined at a round-ended handle, a gap between
 * them. The pointer's place across the figure swings the slats apart about
 * the hinge on a spring, the further right the wider. At rest they stand a
 * little open, the top slat bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous opening (terrain's spring, on an angle); the hit
 * is a fixed screen band, so the swinging slats never move the pick.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = -36, HZ = 36, LEN = 86, W = 9, TH = 2.6, REST = 10, MIN = 4, MAX = 46;
const OUT = rrect(0, -W, LEN, W, 3.5, 4), IN = rrect(1.3, -W + 1.3, LEN - 1.3, W - 1.3, 2.2, 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const s = Math.sin(rad(MAX / 2)), c = Math.cos(rad(MAX / 2));
  fit(C, [[HX - 30, -7, HZ - 5], [HX - 30, 7, HZ + 5], [HX + LEN * c, W, HZ + LEN * s + TH], [HX + LEN * c, -W, HZ - LEN * s - TH], [HX + LEN * c, W, HZ - LEN * s - TH], [HX + LEN * c, -W, HZ + LEN * s]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(HX - 30, -6.5, HX, 6.5, 6, 1.4);
  put(solid(g), prism(P, front, hr, hi, HZ - 5, HZ + 5));
  const low = solid(g), up = solid(g);
  up.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const slat = (deg, w0, w1, wc) => {
    const a = rad(deg), ca = Math.cos(a), sa = Math.sin(a);
    const at = (ring, w) => ring.map((q) => P(HX + q.u * ca - w * sa, q.v, HZ + q.u * sa + w * ca));
    return { sil: poly(hull(at(OUT, w0).concat(at(OUT, w1)))), crease: poly(at(IN, wc)) };
  };

  function draw() {
    const d = sp.x;
    if (Math.abs(d - drawn) < 0.02) return;
    drawn = d;
    put(low, slat(-d / 2, -TH - 0.6, -0.6, -0.6));
    put(up, slat(d / 2, 0.6, TH + 0.6, TH + 0.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const xL = P(HX - 30, 7, HZ)[0] - 10, xR = P(HX + LEN, -W, HZ)[0] + 10;
  const yT = P(HX + LEN * c, 0, HZ + LEN * s)[1] - 20, yB = P(HX + LEN * c, 0, HZ - LEN * s)[1] + 20;
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      over = p[0] > xL && p[0] < xR && p[1] > yT && p[1] < yB ? lerp(MIN, MAX, clamp((p[0] - xL) / (xR - xL), 0, 1)) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "slapstick",
  means: "A slapstick, two slats on one handle: the pointer swings the slats apart, wider to the right.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 140], [298, 162], [240, 150], null],
  mount,
});
