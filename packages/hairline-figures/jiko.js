/**
 * Jiko stove: a waisted metal charcoal stove, a bucket foot with its ash door,
 * a flared bowl with a clay liner, three pot rests on the rim and two side
 * handles, and a bed of charcoal in the liner. The pointer is the draught:
 * the nearer it comes, the hotter the stove, and the glow spreads from the
 * middle coal outwards. At rest one coal glows bright. The slider is how
 * quickly the heat follows.
 *
 * The pattern: a continuous value (a spring) read out as a spread by distance
 * from the centre; the hit is the pointer on the ground plane.
 */
const {
  Cam, circ, facing, fillet, fit, flatDot, hull, lerp, open, place, poly, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, register, solid, put,
} = HL;

const Z1 = 13, Z2 = 30, RF = 17, RW = 13.5, RT = 22, RL = 17, BED = 27.5, REST = 0.4;
const COALS = [[0, 0]];
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; COALS.push([6 * Math.cos(a), 6 * Math.sin(a)]); }
for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; COALS.push([11.5 * Math.cos(a), 11.5 * Math.sin(a)]); }

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.6);
  fit(C, [[-RT - 5, 0, Z2], [RT + 5, 0, Z2], [0, -RT, Z2 + 5], [0, RT, Z2], [RF, RF, 0], [-RF, -RF, 0], [0, 0, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const taper = (r0, z0, r1, z1, rIn) => {
    const s = solid(g);
    put(s, { sil: poly(hull(ringAt(P, circ(r0, 48), z0).concat(ringAt(P, circ(r1, 48), z1)))), crease: open(ringAt(P, run(circ(rIn, 48), front), z1)) });
    return s;
  };
  // the foot, and the ash door cut in the side that faces us
  const foot = taper(RF, 0, RW, Z1, RW - 1);
  const door = fillet([[-7, 2.5], [7, 2.5], [7, 9.5], [-7, 9.5]], [1.8, 1.8, 1.8, 1.8], 4).map(([s, z]) => {
    const a = Math.PI / 4 + s / 16, r = lerp(RF, RW, z / Z1);
    return P(r * Math.cos(a), r * Math.sin(a), z);
  });
  mk("path", { class: "nf lo", d: poly(door) }, foot.g);
  // the bowl, its rim crease and the clay liner
  const bowl = taper(RW + 0.5, Z1, RT, Z2, RT - 1.4);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RL, 48), Z2 - 0.5)) }, bowl.g);
  // handles: a loop out of each side
  for (const a of [Math.PI * 0.75, -Math.PI * 0.25]) {
    const c = Math.cos(a), s = Math.sin(a), pt = (r, z) => P(r * c, r * s, z);
    mk("path", { class: "nf sil", d: open([pt(19, 25), pt(24.5, 25), pt(25.5, 23), pt(24.5, 21), pt(18, 21)]) }, g);
  }
  const rest = (a) => { const s = solid(g), c = Math.cos(a) * 19.5, sn = Math.sin(a) * 19.5; put(s, { sil: poly(hull(ringAt(P, circ(1.8, 16).map((q) => ({ ...q, u: q.u + c, v: q.v + sn })), Z2).concat(ringAt(P, circ(1.8, 16).map((q) => ({ ...q, u: q.u + c, v: q.v + sn })), Z2 + 4.5)))), crease: "" }); };
  rest(Math.PI * 1.2);
  const dots = COALS.map(([x, y]) => { const el = flatDot(g, C, 2.3, "dot off"); place(el, P(x, y, BED)); return { el, r: Math.hypot(x, y), cls: "dot off" }; });
  rest(Math.PI * 0.55); rest(-Math.PI * 0.1);

  const kv = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const heat = spring(REST, kv(value));
  let last = NaN, over = false;
  function draw() {
    if (heat.x === last) return;
    last = heat.x;
    for (const d of dots) {
      const h = heat.x * 1.3 - d.r / 16, cls = h > 0.45 ? "dot" : h > 0.1 ? "dot m" : "dot off";
      if (cls !== d.cls) { d.cls = cls; d.el.setAttribute("class", cls); }
    }
  }
  const B = register(stage, (dt) => { const m = stepS(heat, dt); draw(); return m; });
  bag.add(B.unregister);
  function set(t) {
    heat.t = t;
    read.textContent = over ? Math.round(lerp(150, 700, t)) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z2), r = Math.hypot(x, y);
      over = r < 70;
      set(over ? Math.min(1, Math.max(0.15, 1 - (r - 6) / 60)) : REST);
    },
    leave: () => { over = false; set(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { Object.assign(heat, kv(v)); }, destroy: bag.dispose };
}

hairline({
  name: "jiko",
  means: "A jiko charcoal stove: the nearer the pointer, the hotter it runs, and the glow spreads from the middle coal out.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.6],
  tour: [[200, 118], [140, 150], [250, 210], null],
  mount,
});
