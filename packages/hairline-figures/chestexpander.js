/**
 * Chest expander: two handles, each a round grip on a triangular frame and a
 * cross bar, joined by five coil springs. The pointer is where a hand pulls:
 * the handle on its side slides out to follow it and every coil stretches,
 * clamped at the springs' full reach. At rest the springs sit a little uneven
 * and the near grip is bright. The slider is how far the springs can stretch.
 *
 * The pattern: a continuous pull (a spring per handle); the hit is on the
 * ground-level plane of the springs, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GY = 28, Z = 5, GR = 3.6, ARM = 13, YS = [-18, -9, 0, 9, 18], COILS = 15, CR = 2.1;
const REST = [30, 33], PULL = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const ext = REST[1] + PULL + ARM + GR;
  fit(C, [[-ext, -GY - 2, 0], [ext, GY + 2, 0], [ext, -GY - 2, Z + GR], [-ext, GY + 2, Z + GR], [-ext, GY + 2, 0], [ext, -GY - 2, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const side = (sgn) => {
    const grp = mk("g", {}, g);
    return { sgn, grp, grip: solid(grp), frame: mk("path", { class: "nf sil" }, grp), bar: solid(grp) };
  };
  const left = side(-1);
  const coils = YS.map(() => mk("path", { class: "nf sil" }, g));
  const right = side(1);
  // the near handle paints its bar before its grip, the far one the other way round
  right.grp.append(right.frame, right.bar.g, right.grip.g);
  const H = [left, right];
  const L = [spring(REST[0]), spring(REST[1])];
  let last = "", active = 1;

  function handle(h, x) {
    const gx = h.sgn * (x + ARM), ring = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; ring.push([gx + GR * Math.cos(t), Z + GR * Math.sin(t)]); }
    const pts = ring.flatMap(([px, pz]) => [P(px, -GY, pz), P(px, GY, pz)]);
    put(h.grip, { sil: poly(hull(pts)), crease: seg(P(gx, -GY + 1.5, Z + GR - 0.9), P(gx, GY - 1.5, Z + GR - 0.9)) });
    const bx = h.sgn * x;
    h.frame.setAttribute("d", seg(P(gx, -GY, Z), P(bx, -GY + 6, Z)) + seg(P(gx, GY, Z), P(bx, GY - 6, Z)));
    const [o, i] = rings(bx - 1.8, -GY + 4, bx + 1.8, GY - 4, 1.2, 0.6);
    put(h.bar, prism(P, front, o, i, Z - 2, Z + 2));
  }
  function draw() {
    const key = L[0].x.toFixed(3) + "," + L[1].x.toFixed(3);
    if (key === last) return;
    last = key;
    handle(left, L[0].x); handle(right, L[1].x);
    const x0 = -L[0].x + 1.8, x1 = L[1].x - 1.8, n = COILS * 10;
    YS.forEach((y, k) => {
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, a = t * COILS * Math.PI * 2; pts.push(P(x0 + (x1 - x0) * t, y + CR * Math.cos(a), Z + CR * Math.sin(a))); }
      coils[k].setAttribute("d", "M" + pts.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join("L"));
    });
  }
  const B = register(stage, (dt) => { const a = stepS(L[0], dt), b = stepS(L[1], dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget(over) {
    if (over) {
      active = over[0] >= 0 ? 1 : 0;
      L[active].t = clamp(Math.abs(over[0]) - ARM + 14, REST[active], REST[active] + PULL * value);
      L[1 - active].t = REST[1 - active];
      read.textContent = Math.round((L[0].t + L[1].t) * 0.8) + " cm";
    } else { active = 1; L[0].t = REST[0]; L[1].t = REST[1]; read.textContent = "rest"; }
    H.forEach((h, k) => h.grip.sil.classList.toggle("hi", k === active));
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z);
      retarget(Math.abs(y) < GY + 30 && Math.abs(x) < ext + 30 ? [x, y] : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "chestexpander",
  means: "A chest expander: the handle on the pointer's side pulls out after it and the five coil springs stretch, up to their full reach.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[275, 185], [73, 148], [359, 182], null],
  mount,
});
