/**
 * Davy lamp: a miner's safety lamp, an oil pot, a glass ring, a gauze chimney
 * held by three rods, a brass cap and a hook. The pointer is air drawn to the
 * lamp: the nearer it comes, the higher the flame climbs inside the gauze, on
 * a spring. At rest a low flame burns, the one bright mark. The slider is how
 * quickly the flame follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RP = 19, RG = 12, Z0 = 16, ZG = 30, ZT = 62, H0 = 7, H1 = 25, REACH = 95;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-RP, -RP, 0], [RP, RP, 0], [RP, -RP, 0], [-RP, RP, 0], [0, 0, ZT + 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the oil pot and its collar
  put(solid(g), prism(P, front, circ(RP, 48), circ(RP - 1.4, 48), 0, 12));
  put(solid(g), prism(P, front, circ(RP - 3, 48), circ(RP - 4.2, 48), 12, Z0));
  // the rod behind the flame goes first
  const rods = [0, 120, 240].map((d) => [(RG + 2) * Math.cos((d * Math.PI) / 180), (RG + 2) * Math.sin((d * Math.PI) / 180)]);
  const rod = (p) => put(solid(g), prism(P, front, disc(p[0], p[1], 1.4), null, Z0, ZT));
  rods.filter((p) => p[0] + p[1] < 0).forEach(rod);
  // glass and gauze are see-through: dim outlines, no fill
  const hullAt = (r, z0, z1) => poly(hull(ringAt(P, circ(r, 40), z0).concat(ringAt(P, circ(r, 40), z1))));
  mk("path", { class: "nf lo", d: hullAt(RG - 1, Z0, ZG) }, g);
  mk("path", { class: "nf lo", d: hullAt(RG, ZG, ZT) }, g);
  let mesh = "";
  for (let z = ZG + 6; z < ZT; z += 6) mesh += open(ringAt(P, run(circ(RG, 40), front), z));
  mk("path", { class: "nf lo", d: mesh }, g);
  mk("path", { class: "nf lo", d: seg(P(0, 0, Z0), P(0, 0, Z0 + 3)) }, g);
  const flame = mk("path", { class: "sil hi" }, g);
  rods.filter((p) => p[0] + p[1] >= 0).forEach(rod);
  // the cap, its cone and the hook
  put(solid(g), prism(P, front, circ(RG + 3, 48), circ(RG + 1.8, 48), ZT, ZT + 5));
  const cone = mk("g", {}, g);
  put({ g: cone, sil: mk("path", { class: "sil" }, cone), cr: mk("path", { class: "nf lo" }, cone) }, {
    sil: poly(hull(ringAt(P, circ(RG + 1, 40), ZT + 5).concat(ringAt(P, circ(4, 24), ZT + 13)))),
    crease: open(ringAt(P, run(circ(RG, 40), front), ZT + 5.2)),
  });
  const loop = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(4.5 * Math.cos(t) * 0.707, -4.5 * Math.cos(t) * 0.707, ZT + 18 + 4.5 * Math.sin(t)); });
  mk("path", { class: "nf sil", d: poly(loop) }, g);

  const h = spring(H0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(h.x - drawn) < 0.01) return;
    drawn = h.x;
    const L = [], R = [], base = Z0 + 3;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, w = 3.4 * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - 0.25 * t), z = base + h.x * t;
      L.push(P(-w * 0.707, w * 0.707, z)); R.push(P(w * 0.707, -w * 0.707, z));
    }
    flame.setAttribute("d", poly(L.concat(R.reverse())));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    h.t = t == null ? H0 : H0 + (H1 - H0) * t;
    read.textContent = t == null ? "rest" : `${Math.round(h.t)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      aim(r > REACH ? null : clamp((REACH - r) / (REACH - 20), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "davylamp",
  means: "A Davy safety lamp: the flame climbs inside the gauze as the pointer comes near, and sinks back when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 300], [200, 235], [150, 250], null],
  mount,
});
