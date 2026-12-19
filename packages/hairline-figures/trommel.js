/**
 * Trommel: a long perforated drum lying on two cradles, its holes in
 * staggered rows and its open mouth toward us. The pointer over the drum sets
 * its speed, faster toward the mouth: the drum turns, the holes roll round
 * and fines drop out of the bottom. Leaving lets it spin down and stop. At
 * rest the drum stands still, its mouth bright, a few fines hanging below.
 * The slider is the top speed.
 *
 * The pattern: a continuous value on a spring that drives a rotation; the hit
 * is on the ground plane, which never moves.
 */
const { Cam, clamp, fit, hull, poly, proj, rings, prism, facing, spring, stepS, unproj, disposer, mk, pointer, place, put, register, solid } = HL;

const R = 24, L = 42, ZC = 37, ROWS = 8, PER = 14, VX = 0.612, VZ = 0.5;
const FINES = [[-6, -24, 0.1], [4, -10, 0.55], [-2, 4, 0.3], [8, 16, 0.8], [-9, 26, 0.45], [2, -32, 0.7]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-R, -L, 0], [R, L, 0], [R, -L, ZC + R], [-R, L, ZC + R], [R, L, ZC + R], [-R, -L, ZC + R]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ring = (r, y, n = 56) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, ZC + r * Math.sin(t)); });
  const cradle = (y) => { const [o, i] = rings(-18, y - 3, 18, y + 3, 2, 0.8); put(solid(g), prism(P, front, o, i, 0, ZC - R + 2)); };

  cradle(-30);
  put(solid(g), { sil: poly(hull(ring(R, -L).concat(ring(R, L)))), crease: "" });
  const holes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf hi", d: poly(ring(R, L)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(R - 3, L + 0.2)) }, g);
  const fines = FINES.map(() => mk("circle", { class: "dot off", r: 1.3 }, g));
  cradle(30);

  let rot = 0, fall = 0, last = NaN;
  function draw() {
    if (rot === last) return;
    last = rot;
    const d = [];
    for (let k = 0; k < ROWS; k++) {
      const y = -L + 6 + k * ((2 * L - 12) / (ROWS - 1));
      for (let j = 0; j < PER; j++) {
        const t = rot + ((j + (k % 2) * 0.5) / PER) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        if (VX * c + VZ * s < 0.22) continue;
        d.push(poly(Array.from({ length: 8 }, (_, m) => { const a = (m / 8) * Math.PI * 2, u = 1.6 * Math.cos(a), w = 1.6 * Math.sin(a); return P((R + 0.2) * c - u * s, y + w, ZC + (R + 0.2) * s + u * c); })));
      }
    }
    holes.setAttribute("d", d.join(""));
    FINES.forEach(([x, y, ph], i) => { const f = (ph + fall) % 1; place(fines[i], P(x, y, (ZC - R - 1) * (1 - f))); });
  }

  const sp = spring(0, { k: 60, c: 16 });
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    rot += (sp.x / 60) * Math.PI * 2 * dt;
    fall += (sp.x / 60) * 1.6 * dt;
    draw();
    return m || Math.abs(sp.x) > 0.05;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, under the drum's rest footprint
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    if (Math.abs(x) > R + 30 || Math.abs(y) > L + 30) return null;
    return clamp((y + L) / (2 * L), 0, 1);
  }
  let over = null;
  function aim(f) {
    over = f;
    sp.t = f == null ? 0 : (0.3 + 0.7 * f) * 30 * top;
    read.textContent = f == null ? "rest" : Math.round(sp.t) + " rpm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "trommel",
  means: "A trommel screen: the pointer over the drum sets it turning, faster toward the mouth, and fines drop through the holes.",
  rules: [1, 3, 5, 7],
  range: [0.4, 1, 1.5],
  tour: [[227, 104], [170, 124], [173, 249], null],
  mount,
});
