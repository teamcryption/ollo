/**
 * Wankel rotary engine: the housing block with its peanut-shaped bore, two
 * spark plugs on its flank, and the triangular rotor riding the eccentric
 * shaft, its three tips always on the bore. The nearer the pointer comes, the
 * further the shaft turns and the rotor orbits. At rest a plug is bright.
 *
 * The pattern: one continuous value (a spring on the shaft's angle); the hit is
 * on the block's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, unproj, poly, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TAU = Math.PI * 2, E = 6, RR = 37, ZB = 14, ZR = 20, REST = 0.9;
const plug = (x, y) => circ(2.6, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function rotor(phi, inset) {
  const cx = E * Math.cos(phi), cy = E * Math.sin(phi), psi = phi / 3, out = [];
  const V = (k) => [cx + RR * Math.cos(psi + (k * TAU) / 3), cy + RR * Math.sin(psi + (k * TAU) / 3)];
  for (let k = 0; k < 3; k++) {
    const a = V(k), b = V(k + 1);
    for (let j = 0; j < 12; j++) {
      const t = j / 12, mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t;
      const nx = mx - cx, ny = my - cy, n = Math.hypot(nx, ny), bulge = 5.5 * 4 * t * (1 - t) - inset;
      out.push({ u: mx + (nx / n) * bulge, v: my + (ny / n) * bulge, nu: nx / n, nv: ny / n });
    }
  }
  return { ring: out, cx, cy };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-60, -48, 0], [60, 48, 0], [60, -48, 0], [-60, 48, 0], [-60, -48, ZR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-60, -48, 60, 48, 18, 1.8), 0, ZB));
  const bore = Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * TAU; return P(E * Math.cos(3 * t) + (RR + 2.5) * Math.cos(t), E * Math.sin(3 * t) + (RR + 2.5) * Math.sin(t), ZB); });
  mk("path", { class: "nf lo", d: poly(bore) }, g);
  const plugs = [-12, 12].map((x) => { const s = solid(g); put(s, prism(P, front, plug(x, 42), null, ZB, ZB + 5)); return s; });
  const rot = solid(g), hole = mk("path", { class: "nf lo" }, g), shaft = solid(g);
  put(shaft, prism(P, front, circ(4.2, 24), circ(3.2, 24), ZB, ZR + 3));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const { ring, cx, cy } = rotor(sp.x, 0), inner = rotor(sp.x, 1.5).ring;
    put(rot, prism(P, front, ring, inner, ZB, ZR));
    hole.setAttribute("d", poly(circ(10.5, 32).map((q) => P(cx + q.u, cy + q.v, ZR))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let q = -1;
  function retarget() {
    sp.t = REST + (q < 0 ? 0 : q * 2.5 * TAU);
    rot.sil.classList.toggle("hi", q >= 0);
    plugs[1].sil.classList.toggle("hi", q < 0);
    read.textContent = q < 0 ? "rest" : Math.round(10 + q * 80) * 100 + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB), d = Math.hypot(x, y);
      q = d > 64 ? -1 : clamp(1.15 - d / 50, 0, 1);
      retarget();
    },
    leave: () => { q = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wankel",
  means: "A Wankel rotary engine: the nearer the pointer comes, the further the shaft turns and the triangular rotor orbits its bore.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 150], [250, 180], [150, 190], null],
  mount,
});
