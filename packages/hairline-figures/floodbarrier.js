/**
 * Flood barrier: a demountable flood barrier on its sill, three grooved
 * posts and two bays of stacked aluminium panels. The pointer's place along
 * the barrier says how many courses are in: the panels drop into the posts'
 * grooves one by one, staggered from the last course in, and the courses
 * not yet in hang above the posts, waiting. At rest two courses are in and
 * the third is half-way down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle, upright); the hit is the
 * pointer's screen x against the barrier's rest span, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = [0, 40, 80], N = 5, PH = 8, PT = 44, LIFT = 22, FAV = 2;
const restZ = (k) => k < FAV ? 0 : k === FAV ? LIFT * 0.45 : LIFT;

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const box = [[-8, -9, -4], [88, 9, -4], [88, -9, -4], [-8, 9, -4], [0, -4, N * PH + LIFT], [80, 4, N * PH + LIFT]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-8, -9, 88, 9, 3, 1.5); put(solid(g), prism(P, front, r, i, -4, 0)); }

  const post = (x) => {
    const el = solid(g), [r, i] = rings(x - 3, -4, x + 3, 4, 1.5, 0.7);
    put(el, prism(P, front, r, i, 0, PT));
    mk("path", { class: "nf lo", d: seg(P(x, 4, PT - 3), P(x, 4, 3)) }, el.g);
  };
  const panels = [];
  post(PX[0]);
  for (let b = 0; b < 2; b++) {
    for (let k = 0; k < N; k++) panels.push({ k, b, el: solid(g), z: tween(restZ(k)), last: NaN });
    post(PX[b + 1]);
  }

  function draw(p, lift) {
    if (lift === p.last) return;
    p.last = lift;
    const z = p.k * PH + lift, [r, i] = rings(PX[p.b] + 3, -2.2, PX[p.b + 1] - 3, 2.2, 1, 0.5);
    put(p.el, prism(P, front, r, i, z, z + PH - 0.8));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    panels.forEach((p) => { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q)), xa = P(0, 0, 0)[0], xb = P(80, 0, 0)[0];
  const y0 = Math.min(...sc.map((q) => q[1])) - 10, y1 = Math.max(...sc.map((q) => q[1])) + 10;
  function hit([sx, sy]) {
    if (sy < y0 || sy > y1 || sx < Math.min(xa, xb) - 20 || sx > Math.max(xa, xb) + 20) return -1;
    return clamp(1 + Math.floor(clamp((sx - xa) / (xb - xa), 0, 0.999) * N), 1, N);
  }

  let n = -2, prev = FAV;
  function setActive(a) {
    if (a === n) return;
    const now = performance.now();
    n = a;
    panels.forEach((p) => {
      const z = a < 0 ? restZ(p.k) : p.k < a ? 0 : LIFT;
      tset(p.z, z, now, Math.abs(p.k - prev) * stag);
      p.el.sil.classList.toggle("hi", p.k === (a < 0 ? FAV : a - 1));
    });
    prev = a < 0 ? FAV : a;
    read.textContent = a < 0 ? "rest" : `${a * 20} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "floodbarrier",
  means: "A demountable flood barrier: toward the pointer's side more panels drop into the posts, one course after another.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[160, 190], [195, 175], [231, 156], null],
  mount,
});
