/**
 * Bike child seat: a rear-mounted shell seat on its rack rails, a tall
 * backrest with harness straps, side guards and two footrests on stalks. The
 * pointer is how far back it leans: the whole shell tips on its pivot toward
 * the pointer, further the further back the pointer is. At rest it leans
 * back a little, the backrest bright. The slider is how quickly it follows
 * (a stiffer or softer spring).
 *
 * The pattern: a continuous recline (one spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], PY = -4, PZ = 22, MAX = 24, REST = 8;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-15, -26, 0], [15, 20, 0], [-15, -30, 58], [15, -30, 58], [-15, -12, 60], [15, 20, 30]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  /** A rounded plate: centre o, face axes u, v (half sizes hu, hv), thickness along w (half hw). */
  function slab(o, u, v, w, hu, hv, hw, r, b) {
    const pt = (s, q, t) => P(...[0, 1, 2].map((j) => o[j] + u[j] * s + v[j] * q + w[j] * t));
    const R = rrect(-hu, -hv, hu, hv, r, 4), I = rrect(-hu + b, -hv + b, hu - b, hv - b, Math.max(0.3, r - b), 4);
    const sg = Math.sign(w[0] * V[0] + w[1] * V[1] + w[2] * V[2]) || 1;
    return { sil: poly(hull(R.map((q) => pt(q.u, q.v, hw)).concat(R.map((q) => pt(q.u, q.v, -hw))))), crease: poly(I.map((q) => pt(q.u, q.v, sg * hw))) };
  }

  // the fixed rack rails and pivot block
  put(solid(g), slab([-7, -5, 17.5], Y, X, Z, 20, 1.6, 1.5, 1.5, 0.5));
  put(solid(g), slab([7, -5, 17.5], Y, X, Z, 20, 1.6, 1.5, 1.5, 0.5));
  put(solid(g), slab([0, PY, 20.5], X, Y, Z, 8, 4, 1.5, 1.5, 0.6));
  const parts = ["back", "straps", "wingL", "pan", "footL", "wingR", "footR"];
  const el = {};
  for (const p of parts) el[p] = p === "straps" ? mk("path", { class: "nf lo" }, g) : solid(g);

  const rc = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const deg = rc.x;
    if (Math.abs(deg - drawn) < 0.01) return;
    drawn = deg;
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const R = ([x, y, z]) => [x, PY + (y - PY) * c - (z - PZ) * s, PZ + (y - PY) * s + (z - PZ) * c];
    const Yr = [0, c, s], Zr = [0, -s, c];
    put(el.back, slab(R([0, -11, 42]), X, Zr, Yr, 13, 17, 1.5, 6, 1.4));
    el.straps.setAttribute("d", [-5, 5].map((x) => seg(P(...R([x, -9.4, 53])), P(...R([x * 0.6, -9.4, 30])))).join("") + seg(P(...R([0, -9.4, 30])), P(...R([0, -9.4, 27]))));
    put(el.wingL, slab(R([-14, -2, 31]), Yr, Zr, X, 8, 6, 1, 3, 0.8));
    put(el.pan, slab(R([0, 0, 24.5]), X, Yr, Zr, 12, 10, 2, 4, 1.2));
    put(el.footL, foot(R, Yr, Zr, -8));
    put(el.wingR, slab(R([14, -2, 31]), Yr, Zr, X, 8, 6, 1, 3, 0.8));
    put(el.footR, foot(R, Yr, Zr, 8));
  }
  function foot(R, Yr, Zr, x) {
    const stalk = slab(R([x, 11, 15]), X, Zr, Yr, 2, 8, 1, 1.5, 0.5), cup = slab(R([x, 14, 7.5]), X, Yr, Zr, 3.2, 4.5, 1.2, 1.6, 0.6);
    return { sil: stalk.sil + cup.sil, crease: cup.crease };
  }

  const B = register(stage, (dt) => { const m = stepS(rc, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    rc.t = over ? clamp((20 - over[1]) / 70, 0, 1) * MAX : REST;
    el.back.sil.classList.toggle("hi", true);
    read.textContent = over ? Math.round(rc.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 55 && y > -75 && y < 55 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { rc.k = 100 * v; rc.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "childbikeseat",
  means: "A rear bike child seat on its rack rails: the shell tips back on its pivot toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[98, 288], [251, 212], [302, 186], null],
  mount,
});
