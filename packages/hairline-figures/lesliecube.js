/**
 * Leslie cube: a hollow metal cube on a turntable foot, a filler cap on its
 * lid, and four faces finished differently, told apart by the panel on each:
 * plain, one rule, two, three. The pointer is the detector: the cube turns on
 * a spring to present a face toward it, and that face's panel is bright. At
 * rest the cube stands a little askew, the cap bright. The slider is how
 * quickly the cube turns (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle, as the
 * office chairs); the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 19, Z0 = 12, Z1 = 50, REST = 0.42;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.55);
  fit(C, [[-27, -27, 0], [27, 27, 0], [27, -27, 0], [-27, 27, 0], [0, 0, Z1 + 6], [-27, 0, Z1], [0, -27, Z1]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const V = [0.7071, 0.7071];

  put(solid(g), prism(P, front, circ(17, 56), circ(15.6, 56), 0, 4));
  put(solid(g), prism(P, front, circ(5, 32), null, 4, Z0));
  const body = solid(g);
  const faces = [0, 1, 2, 3].map((i) => ({ i, panel: mk("path", { class: "nf lo" }, g), rules: mk("path", { class: "nf lo" }, g) }));
  const cap = solid(g);
  put(cap, prism(P, front, circ(4.5, 32), circ(3.6, 32), Z1, Z1 + 5));
  const [ring, inner] = rings(-H, -H, H, H, 4, 1.4);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  const facePt = (n, t, tv, z) => P(n[0] * (H + 0.05) + t * tv[0], n[1] * (H + 0.05) + t * tv[1], z);
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const a = sp.x;
    put(body, prism(P, front, turn(ring, a), turn(inner, a), Z0, Z1));
    for (const f of faces) {
      const b = a + (f.i * Math.PI) / 2, n = [Math.cos(b), Math.sin(b)], tv = [-n[1], n[0]];
      if (n[0] * V[0] + n[1] * V[1] < 0.12) { f.panel.setAttribute("d", ""); f.rules.setAttribute("d", ""); continue; }
      const pts = [facePt(n, -12, tv, Z0 + 6), facePt(n, 12, tv, Z0 + 6), facePt(n, 12, tv, Z1 - 6), facePt(n, -12, tv, Z1 - 6)];
      f.panel.setAttribute("d", poly(fillet(pts, [2.5, 2.5, 2.5, 2.5])));
      let d = "";
      for (let k = 1; k <= f.i; k++) { const z = Z0 + 6 + (k * (Z1 - Z0 - 12)) / (f.i + 1); d += open([facePt(n, -8, tv, z), facePt(n, 8, tv, z)]); }
      f.rules.setAttribute("d", d);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let aim = null;
  function retarget() {
    let best = -1;
    if (aim == null) sp.t = sp.t + (wrap(4 * (REST - sp.t)) / 4);
    else {
      let bd = Infinity;
      for (let i = 0; i < 4; i++) { const d = wrap(aim - (sp.t + (i * Math.PI) / 2)); if (Math.abs(d) < Math.abs(bd)) { bd = d; best = i; } }
      sp.t += bd;
    }
    faces.forEach((f) => f.panel.setAttribute("class", f.i === best ? "nf hi" : "nf lo"));
    const goal = aim == null ? REST : aim;
    cap.sil.classList.toggle("hi", aim == null);
    let deg = Math.round((wrap(goal) * 180) / Math.PI);
    if (deg < 0) deg += 360;
    read.textContent = aim == null ? "rest" : deg + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], (Z0 + Z1) / 2), r = Math.hypot(x, y);
      aim = r > 85 || r < 3 ? null : Math.atan2(y, x);
      retarget();
    },
    leave: () => { aim = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lesliecube",
  means: "A Leslie cube on its turntable: the cube turns to present a face toward the pointer, and that face's panel is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 148], [250, 170], [200, 240], null],
  mount,
});
