/**
 * Molinillo: a Mexican wooden chocolate whisk, a turned handle with beads, a
 * grooved bulb head and two loose carved rings riding on its neck. The
 * pointer is the palms rubbing the handle: across the whisk it spins faster
 * the further from the middle, the grooves run round and the loose rings
 * hop. At rest it stands still, a ring cocked, its knob bright. The slider is
 * how quickly it spins up.
 *
 * The pattern: a continuous speed (a spring on one rate); the hit is the
 * whisk's rest band on screen, which never moves.
 */
const { Cam, clamp, fit, hull, poly, open, proj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const TL = 0.55, WMAX = 240, V = [-0.5 * Math.sin(TL), 0.866, 0.5 * Math.cos(TL)];
const H = [Math.SQRT1_2, -Math.SQRT1_2, 0], D = [Math.SQRT1_2, Math.SQRT1_2, 0];
const L = ([lx, ly, lz]) => { const a = lx * Math.cos(TL) + lz * Math.sin(TL), z = -lx * Math.sin(TL) + lz * Math.cos(TL); return [a * H[0] + ly * D[0], a * H[1] + ly * D[1], z + 4]; };
const circle = (r, z, n = 32, ox = 0, oy = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [ox + r * Math.cos(t), oy + r * Math.sin(t), z]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-16, -16, 0], [16, 16, 0], [-16, 16, 0], [16, -16, 0], [0, 0, 150], [-4, 0, 150], [4, 0, 150]].map(L), 200, 166);
  const P0 = proj(C), P = (x, y, z) => P0(...L([x, y, z])), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const g = mk("g", {}, svg);
  const lathe = (prof, ox = 0, oy = 0) => poly(hull(pr(prof.flatMap(([r, z]) => circle(r, z, 32, ox, oy)))));
  const bulb = solid(g);
  put(bulb, { sil: lathe([[6, 0], [12, 5], [15, 11], [14.5, 16], [11, 21]]), crease: "" });
  const grooves = mk("path", { class: "nf lo" }, g);
  put(solid(g), { sil: lathe([[10, 21], [10, 24]]), crease: poly(pr(circle(9, 24))) });
  const rings = [0, 1].map(() => ({ s: solid(g), hole: mk("path", { class: "nf lo" }, g), neck: solid(g) }));
  const parts = [[[4.2, 44], [4.2, 48]], [[2.6, 48], [2.6, 112]], [[3.9, 112], [3.9, 118]], [[2.6, 118], [2.6, 140]], [[3.4, 140], [4, 146], [2.4, 150]]];
  let knob;
  for (const pf of parts) { knob = solid(g); put(knob, { sil: lathe(pf), crease: "" }); }
  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let ang = 0.35, time = 0, last = "";

  function draw() {
    const key = ang.toFixed(3) + sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    let d = "";
    for (let i = 0; i < 10; i++) {
      const t = ang + (i / 10) * Math.PI * 2, cx = Math.cos(t), cy = Math.sin(t);
      if (cx * V[0] + cy * V[1] > 0.1) d += open(pr([[7 * cx, 7 * cy, 2], [13.6 * cx, 13.6 * cy, 8], [14.6 * cx, 14.6 * cy, 14], [11.6 * cx, 11.6 * cy, 20]]));
    }
    grooves.setAttribute("d", d);
    const amp = Math.abs(sp.x) / WMAX;
    let z = 24;
    rings.forEach((r, k) => {
      const hop = k === 1 ? 1.4 + 6 * amp * (0.5 + 0.5 * Math.sin(time * 19 + 1)) : 2.4 * amp * (0.5 + 0.5 * Math.sin(time * 23)), ox = (k ? 1 : -1) * 1.6 * amp * Math.cos(time * 15);
      const z0 = z + hop, z1 = z0 + 3.4;
      put(r.s, { sil: lathe([[8.6, z0], [8.6, z1]], ox, ox), crease: "" });
      r.hole.setAttribute("d", poly(pr(circle(5, z1, 24, ox, ox))));
      z = z1;
      put(r.neck, { sil: lathe([[2.6, z1], [2.6, k ? 44 : z1 + 1.5]]), crease: "" });
    });
  }

  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    ang += (sp.x / 60) * Math.PI * 2 * dt; time += dt;
    draw();
    return m || Math.abs(sp.x) > 0.5;
  });
  bag.add(B.unregister);

  const A = P(0, 0, 0), T = P(0, 0, 150);
  let over = null;
  function retarget() {
    sp.t = over === null ? 0 : over;
    knob.sil.classList.toggle("hi", over === null);
    bulb.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(Math.abs(over)) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = T[0] - A[0], dy = T[1] - A[1], L2 = dx * dx + dy * dy;
      const t = ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2, d = ((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / Math.sqrt(L2);
      over = t < -0.05 || t > 1.05 || Math.abs(d) > 80 ? null : clamp(d / 50, -1, 1) * WMAX || 30;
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
  name: "molinillo",
  means: "A molinillo chocolate whisk: rubbed by the pointer it spins, its grooved head turning and its loose rings hopping.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[164, 252], [300, 240], [240, 140], null],
  mount,
});
