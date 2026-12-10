/**
 * Marshalling wands: a pair of lit wands in a weighted grip stand. The pointer
 * is where the aircraft should go: both wands swing to lean toward it, the
 * nearer one farther, each on its own spring, and the nearer wand is bright.
 * At rest they stand in an uneven V, the left one bright. The read-out is the
 * bearing the wands signal, in degrees. The slider is how far they lean.
 *
 * The pattern: a continuous aim (a spring per tip component); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PIV = [[-8, 8, 9], [8, -8, 9]], LEN = 46, REST = [[-0.34, 0.3], [0.12, -0.26]];

function cyl(P, c, d, off, len, r0, r1, n = 20) {
  let u = [d[1], -d[0], 0]; const un = Math.hypot(...u);
  u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (o, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  const a = ring(off, r0), b = ring(off + len, r1);
  return { sil: poly(hull(a.concat(b))), cap: poly(b) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const ext = [[-34, -34, 30], [34, 34, 0], [34, -34, 20], [-34, 34, 20], [0, 0, 9 + LEN + 2]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-17, -17, 17, 17, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [hr, hi] = rings(-13, -13, 13, 13, 5, 1.2);
  put(solid(g), prism(P, front, hr, hi, 5, 9));
  let gain = value;
  const wands = PIV.map((c, k) => {
    const grp = mk("g", {}, g);
    return {
      k, c, grp,
      grip: mk("path", { class: "sil" }, grp), body: mk("path", { class: "sil" }, grp), cap: mk("path", { class: "nf lo" }, grp),
      sx: spring(REST[k][0]), sy: spring(REST[k][1]), key: "",
    };
  });

  function draw(w) {
    const key = w.sx.x.toFixed(3) + "," + w.sy.x.toFixed(3);
    if (key === w.key) return;
    w.key = key;
    const dz = Math.sqrt(Math.max(0.05, 1 - w.sx.x ** 2 - w.sy.x ** 2)), n = Math.hypot(w.sx.x, w.sy.x, dz);
    const d = [w.sx.x / n, w.sy.x / n, dz / n];
    const gp = cyl(P, w.c, d, 0, 12, 3, 3), bd = cyl(P, w.c, d, 12, LEN - 12, 4.2, 4.8);
    w.grip.setAttribute("d", gp.sil);
    w.body.setAttribute("d", bd.sil);
    w.cap.setAttribute("d", bd.cap);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const w of wands) { if (stepS(w.sx, dt)) m = true; if (stepS(w.sy, dt)) m = true; draw(w); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = 0;
    if (over) {
      const ds = wands.map((w) => Math.hypot(over[0] - w.c[0], over[1] - w.c[1]));
      near = ds[0] <= ds[1] ? 0 : 1;
      const r = Math.hypot(over[0], over[1]) || 1, lean = clamp((r / 60) * gain, 0.25, 0.7);
      wands.forEach((w, k) => {
        const f = k === near ? 1 : 0.72;
        w.sx.t = (over[0] / r) * lean * f; w.sy.t = (over[1] / r) * lean * f;
      });
      const deg = Math.round(((Math.atan2(over[1], over[0]) * 180) / Math.PI + 360) % 360);
      read.textContent = deg + "°";
    } else {
      wands.forEach((w, k) => { w.sx.t = REST[k][0]; w.sy.t = REST[k][1]; });
      read.textContent = "rest";
    }
    wands.forEach((w, k) => w.body.classList.toggle("hi", k === near));
    // the wand nearer the viewer is painted last
    const a = wands[0].sx.t + wands[0].sy.t, b = wands[1].sx.t + wands[1].sy.t;
    if (a > b + 0.2) wands[0].grp.after(wands[1].grp); else wands[1].grp.after(wands[0].grp);
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 90 || r < 3 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { gain = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "marshallingwands",
  means: "A pair of marshalling wands in a grip stand: both swing to lean toward the pointer, the nearer one farther and bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[310, 210], [90, 210], [200, 270], null],
  mount,
});
