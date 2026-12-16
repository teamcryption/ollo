/**
 * Planting bar: a tree-planting bar standing in a block of soil, a flat
 * wedge blade on a long shaft with a foot pedal and a T handle. The pointer's
 * height over the bar is how far the blade is pushed: lower is deeper, and
 * the bar sinks on a spring. At rest the blade is a little way in, the pedal
 * bright. The slider is the deepest push.
 *
 * The pattern: a continuous value on a spring; the hit is a fixed screen
 * column taken from the rest pose, so the sinking bar never moves it.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SW = 26, SOIL = 16, BL = 22, SH = 52, REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxD = value;
  const C = Cam(45, 0.5, 2.15);
  const TOP = BL + SH + 4;
  fit(C, [[-SW, -SW, -SOIL], [SW, SW, -SOIL], [SW, -SW, -SOIL], [-SW, SW, -SOIL], [0, -14, TOP], [0, 14, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-SW, -SW, SW, SW, 6, 2);
  put(solid(g), prism(P, front, sr, si, -SOIL, 0));
  const [lr] = rings(-12, -2, 12, 2, 1.2, 0.4);
  mk("path", { class: "nf lo", d: poly(lr.map((q) => P(q.u, q.v, 0))) }, g);
  const blade = solid(g), pedal = solid(g), shaft = solid(g), handle = solid(g);
  const dep = spring(REST);
  let last = NaN;

  function draw() {
    const d = Math.round(dep.x * 100) / 100;
    if (d === last) return;
    last = d;
    const b0 = -d, bt = b0 + BL, top = bt + SH;
    const [br, bi] = rings(-11, -1.4, 11, 1.4, 1, 0.45);
    put(blade, prism(P, front, br, bi, Math.max(0, b0), bt));
    const [pr, pi] = rings(-20, -4, -11, 4, 1.5, 0.7);
    put(pedal, prism(P, front, pr, pi, bt, bt + 2.5));
    const [hr, hi] = rings(-2, -2, 2, 2, 1.8, 0.6);
    put(shaft, prism(P, front, hr, hi, bt, top));
    const [tr, ti] = rings(-2, -14, 2, 14, 2, 0.7);
    put(handle, prism(P, front, tr, ti, top, top + 4));
  }

  const B = register(stage, (dt) => { const m = stepS(dep, dt); draw(); return m; });
  bag.add(B.unregister);

  // the fixed column the pointer reads, from the rest pose
  const cx = P(0, 0, 0)[0], yTop = P(0, 0, TOP)[1], yBot = P(0, 0, -SOIL)[1];
  let over = null;
  function retarget() {
    dep.t = over === null ? REST : over * maxD;
    blade.sil.classList.toggle("hi", over !== null);
    pedal.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(dep.t) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = Math.abs(sx - cx) < 70 && sy > yTop - 20 && sy < yBot + 20;
      over = inside ? clamp((sy - yTop) / (yBot - yTop), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxD = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "plantingbar",
  means: "A tree-planting bar in a block of soil: the lower the pointer, the deeper the blade is pushed in.",
  rules: [1, 3, 5, 8],
  range: [12, 18, 21],
  tour: [[200, 100], [200, 170], [200, 228], null],
  mount,
});
