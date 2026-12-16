/**
 * Goniometer: a clinical joint protractor lying flat, a round head with a
 * degree ring, a fixed arm and a movable arm on a pivot. The pointer is where
 * the movable arm should point: it swings round the head toward it on a
 * spring, and the read-out gives the angle between the arms. At rest the arms
 * stand open at 140°, the movable one bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous aim on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 17, AL = 96, AW = 6.5, T = 2.2, REST = 140;
const turn = (ring, deg) => {
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
  return ring.map((q) => ({ ...q, u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const box = [[0, -R - 2, 0], [R + 2, 0, 0], [0, R + 2, 0]];
  for (let d = -10; d <= 180; d += 10) { const t = d * Math.PI / 180; box.push([Math.cos(t) * (AL + 2), Math.sin(t) * (AL + 2), 0], [Math.cos(t) * (AL + 2), Math.sin(t) * (AL + 2), 3 * T]); }
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the fixed arm runs toward -x, with the head at the pivot
  const [fr, fi] = rings(-AW, -AW, AL, AW, AW, 1.6);
  put(solid(g), prism(P, front, turn(fr, 180), turn(fi, 180), 0, T));
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 1.6, 48), 0, T));
  let ticks = "";
  for (let k = 0; k < 36; k++) {
    const t = (k / 36) * Math.PI * 2, r0 = k % 3 === 0 ? R - 5 : R - 3.4;
    ticks += seg(P(Math.cos(t) * r0, Math.sin(t) * r0, T), P(Math.cos(t) * (R - 1.6), Math.sin(t) * (R - 1.6), T));
  }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const arm = solid(g), line = mk("path", { class: "nf lo" }, g), knob = solid(g);
  arm.sil.classList.add("hi");
  put(knob, prism(P, front, circ(3.6, 20), circ(2.2, 20), 2 * T, 2 * T + 1.6));
  const [mr, mi] = rings(-AW, -AW, AL, AW, AW, 1.6);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const psi = 180 - sp.x;
    put(arm, prism(P, front, turn(mr, psi), turn(mi, psi), T, 2 * T));
    const c = Math.cos(psi * Math.PI / 180), s = Math.sin(psi * Math.PI / 180);
    line.setAttribute("d", seg(P(c * (R + 2), s * (R + 2), 2 * T), P(c * (AL - 4), s * (AL - 4), 2 * T)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], T);
      if (Math.hypot(x, y) < AL + 30) {
        over = true;
        const th = ((180 - Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
        sp.t = th > 285 ? 10 : clamp(th, 10, 190);
      }
    }
    if (!over) sp.t = REST;
    read.textContent = over ? `${Math.round(sp.t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "goniometer",
  means: "A joint protractor lying flat: its movable arm swings round the degree head toward the pointer and reads the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[125, 182], [300, 210], [110, 120], null],
  mount,
});
