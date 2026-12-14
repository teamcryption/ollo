/**
 * Slitter rewinder: a parent roll cantilevered from a back frame feeds its
 * web over a row of circular knives, which cut it into four strips that wind
 * onto four narrow rolls on the front shaft. The pointer along the shaft
 * winds the strips on: the roll under it grows most, the others less with
 * distance, and the parent roll shrinks by what they took. At rest the
 * narrow rolls are uneven and roll 2 is bright. The slider is how far the
 * winding spreads.
 *
 * The pattern: one spring per roll, a falloff from the pointer's x on the
 * ground plane, which never moves.
 */
const { Cam, clamp, fit, hull, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid, facing } = HL;

const PY = -30, PZ = 54, RY = 28, RZ = 22, X0 = -46, X1 = 42, GAP = 4, N = 4;
const W = (X1 - X0 - GAP * (N - 1)) / N, XS = Array.from({ length: N }, (_, i) => X0 + i * (W + GAP));
const REST = [0.25, 0.45, 0.1, 0.35];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 50 * value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-60, -50, 0], [50, 50, 0], [50, -50, 0], [-60, 50, 0], [-58, -46, 86], [0, PY, PZ + 28]], 200, 164);
  const P = proj(C), front = facing(C);
  const ringX = (x, y, z, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const cylX = (x0, x1, y, z, r) => ({ sil: poly(hull(ringX(x0, y, z, r).concat(ringX(x1, y, z, r)))), crease: poly(ringX(x1, y, z, r * 0.3)) });
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-60, -50, 50, 50, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const [fr, fi] = rings(-60, -48, -52, 44, 6, 1.6);
  put(solid(g), prism(P, front, fr, fi, 8, 86));
  const parent = solid(g), strips = XS.map(() => mk("path", { class: "lo" }, g));
  put(solid(g), cylX(-52, X1 + 4, -4, 64, 2.5));
  const knives = XS.slice(1).map((x) => { const s = solid(g); put(s, cylX(x - GAP / 2 - 0.8, x - GAP / 2 + 0.8, -4, 64, 8)); return s; });
  put(solid(g), cylX(-52, X1 + 6, RY, RZ, 3));
  const rolls = XS.map((x, k) => ({ k, x, mid: x + W / 2, s: solid(g), sp: spring(REST[k]) }));
  const pr = spring(0);
  let last = "";

  function draw() {
    const key = rolls.map((r) => r.sp.x.toFixed(3)).join() + pr.x.toFixed(3);
    if (key === last) return;
    last = key;
    const Rp = 28 - 12 * pr.x;
    put(parent, cylX(X0 - 2, X1 + 2, PY, PZ, Rp));
    rolls.forEach((r, i) => {
      const rr = 7 + 15 * r.sp.x;
      strips[i].setAttribute("d", poly([P(r.x, PY, PZ + Rp), P(r.x + W, PY, PZ + Rp), P(r.x + W, RY - rr * 0.3, RZ + rr * 0.95), P(r.x, RY - rr * 0.3, RZ + rr * 0.95)]));
      put(r.s, cylX(r.x, r.x + W, RY, RZ, rr));
    });
  }

  const B = register(stage, (dt) => { let m = stepS(pr, dt); for (const r of rolls) m = stepS(r.sp, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = 1;
    if (over !== null) { let bd = Infinity; rolls.forEach((r) => { const d = Math.abs(r.mid - over); if (d < bd) { bd = d; near = r.k; } }); }
    rolls.forEach((r) => {
      r.sp.t = over === null ? REST[r.k] : clamp(1 - Math.abs(r.mid - over) / reach, 0.15, 1);
      r.s.sil.classList.toggle("hi", r.k === near);
    });
    pr.t = rolls.reduce((a, r) => a + r.sp.t, 0) / N;
    read.textContent = over === null ? "rest" : Math.round(60 + 540 * rolls[near].sp.t) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -62 && x < 54 && y > -54 && y < 54 ? clamp(x, X0, X1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = 50 * v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "slitter",
  means: "A slitter rewinder: the parent roll's web is cut into strips that wind onto narrow rolls, most where the pointer is.",
  rules: [1, 2, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 205], [170, 186], [235, 150], null],
  mount,
});
