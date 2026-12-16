/**
 * Measuring machine (CMM): a granite table with a part on it, and a bridge
 * riding the table whose carriage holds a vertical quill with a probe. The
 * bridge and carriage follow the pointer on springs; over the part the quill
 * lowers until the probe touches it, elsewhere it stays raised. At rest the
 * probe hovers over the part and the quill is bright.
 *
 * The pattern: a continuous aim in x, y and z; the hit is the part's rest
 * footprint on the plane of its top, which never moves.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, place, put, register, solid,
} = HL;

const TZ = 14, PZ = 28, BZ = 70, UP = 44, PART = [30, 22, 58, 48], REST = [42, 30, 36];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, 0], [90, 70, 0], [90, 0, 0], [0, 70, 0], [2, 5, BZ + 10], [88, 5, BZ + 10], [88, 65, BZ + 10], [2, 65, BZ + 10]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(solid(g), 0, 0, 90, 70, 0, TZ, 4, 2);
  const farLeg = solid(g);
  box(solid(g), PART[0], PART[1], PART[2], PART[3], TZ, PZ, 2.5, 1.2);
  const beam = solid(g), car = solid(g), quill = solid(g);
  const tip = mk("circle", { r: 2.2, class: "dot m" }, g);
  const nearLeg = solid(g);
  quill.sil.classList.add("hi");

  const sx = spring(REST[0]), sy = spring(REST[1]), sz = spring(REST[2]);
  let last = "", over = false;
  function draw() {
    const key = [sx.x, sy.x, sz.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = sx.x, by = sy.x - 9, z = sz.x;
    box(farLeg, 2, by - 4, 10, by + 4, TZ, BZ, 2, 1);
    box(beam, 2, by - 5, 88, by + 5, BZ, BZ + 10, 3, 1.4);
    box(car, x - 6, by + 5, x + 6, by + 13, BZ - 8, BZ + 14, 2.5, 1.2);
    box(quill, x - 2.5, by + 6.5, x + 2.5, by + 11.5, z + 4, BZ + 12, 1.5, 0.8);
    place(tip, P(x, sy.x, z + 2.2));
    box(nearLeg, 80, by - 4, 88, by + 4, TZ, BZ, 2, 1);
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(sz, dt); draw(); return a || b || c; });
  bag.add(B.unregister);
  function aim(x, y, on) {
    sx.t = x; sy.t = y; sz.t = on ? PZ : on === null ? REST[2] : UP;
    const dev = Math.round(gap * (Math.sin(x / 5) + Math.cos(y / 4)));
    read.textContent = on ? (dev >= 0 ? "+" : "") + dev + " µm" : on === null ? "rest" : "lift";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [x, y] = unproj(C, px, py, PZ), cx = clamp(x, 16, 72), cy = clamp(y, 14, 60);
      over = x > PART[0] && x < PART[2] && y > PART[1] && y < PART[3];
      aim(cx, cy, over);
    },
    leave: () => aim(REST[0], REST[1], null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST[0], REST[1], null);
  return { set: (v) => { gap = v; }, destroy: bag.dispose };
}

hairline({
  name: "measuringmachine",
  means: "A coordinate measuring machine: the bridge follows the pointer and the probe lowers onto the part beneath it.",
  rules: [1, 3, 5, 8],
  range: [1, 3, 6],
  tour: [[199, 183], [170, 180], [240, 220], null],
  mount,
});
