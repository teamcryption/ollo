/**
 * Lantern clock: a brass box clock on a foot plate, four corner pillars with
 * finials, a bell on crossed straps over the top and a hammer beside it. The
 * single hand turns on a spring to point at the pointer, and the hammer lifts
 * from the bell as the hand nears the hour. At rest the hand sits near ten.
 * The slider is how far the hammer can lift.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * dial's own plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, run, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const B = 12, PIL = 13.4, TOP = 50, DC = 29, DR = 9, REST = rad(-62), FIN = 14.5, ARM = 13;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PROF = [[64, 12], [65.5, 11.6], [68, 10.2], [73, 9.1], [78, 7.6], [81, 5.2], [82.6, 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-17, -17, 0], [17, 17, 0], [17, -17, 0], [-17, 17, 0], [0, 0, 90], [-19, 19, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const post = (x, y, r, z0, z1) => put(solid(g), prism(P, front, disc(x, y, r), null, z0, z1));
  const strap = (sx, sy) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; pts.push(P(sx * Math.cos(a), sy * Math.cos(a), TOP + 3.5 + 33 * Math.sin(a))); }
    mk("path", { class: "nf sil", d: open(pts) }, g);
  };

  box(-17, -17, 17, 17, 2, 1, 0, 4);
  post(-PIL, -PIL, 1.9, 4, TOP); post(PIL, -PIL, 1.9, 4, TOP); post(-PIL, PIL, 1.9, 4, TOP);
  box(-B, -B, B, B, 1.2, 1, 4, TOP);
  post(PIL, PIL, 1.9, 4, TOP);
  box(-17, -17, 17, 17, 2, 1, TOP, TOP + 3.5);
  post(-FIN, -FIN, 1.5, TOP + 3.5, TOP + 8); strap(-16, 0); strap(0, -16);
  post(FIN, -FIN, 1.5, TOP + 3.5, TOP + 8); post(-FIN, FIN, 1.5, TOP + 3.5, TOP + 8);
  // the bell: rings stacked up its profile, its lip as the crease
  const bell = solid(g);
  put(bell, {
    sil: poly(hull(PROF.flatMap(([z, r]) => ringAt(P, circ(r, 40), z)))),
    crease: open(ringAt(P, run(circ(10.8, 40), front), 65.6)),
  });
  strap(16, 0); strap(0, 16);
  post(0, 0, 1.4, TOP + 36, TOP + 39.5);
  post(FIN, FIN, 1.5, TOP + 3.5, TOP + 8);
  // the hammer on the left side, pivoting on the top plate
  const arm = mk("path", { class: "nf sil" }, g), head = mk("path", { class: "sil" }, g);
  // the dial on the front face (x = B)
  const F = (u, w) => P(B + 0.05, -u, w);
  const cp = (r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return F(r * Math.sin(t), DC + r * Math.cos(t)); });
  mk("path", { class: "nf", d: poly(cp(DR)) }, g);
  let ticks = "";
  for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t); ticks += seg(F(7.4 * s, DC + 7.4 * c), F(DR * s, DC + DR * c)); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const hand = mk("path", { class: "nf hi" }, g);
  const boss = mk("circle", { class: "dot", r: 1.4 }, g);
  place(boss, F(0, DC));
  const O = F(0, DC), A = F(1, DC), Bv = F(0, DC + 1);
  const ax = A[0] - O[0], ay = A[1] - O[1], bx = Bv[0] - O[0], by = Bv[1] - O[1], det = ax * by - ay * bx;

  const th = spring(REST), ph = spring(0.06);
  let last = "", over = false;
  function draw() {
    const key = th.x.toFixed(4) + "," + ph.x.toFixed(4);
    if (key === last) return;
    last = key;
    const s = Math.sin(th.x), c = Math.cos(th.x);
    hand.setAttribute("d", seg(F(-2.2 * s, DC - 2.2 * c), F(7.2 * s, DC + 7.2 * c)));
    const rr = 13.4 + ARM * Math.sin(ph.x), hz = TOP + 3.5 + ARM * Math.cos(ph.x), D = Math.SQRT1_2;
    arm.setAttribute("d", seg(P(-13.4 * D, 13.4 * D, TOP + 3.5), P(-rr * D, rr * D, hz)));
    head.setAttribute("d", poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2, q = rr + 2.3 * Math.cos(t); return P(-q * D, q * D, hz + 2.3 * Math.sin(t)); })));
  }
  const L = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(ph, dt); draw(); return a || b; });
  bag.add(L.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const x = p[0] - O[0], y = p[1] - O[1], u = (x * by - y * bx) / det, w = (ax * y - ay * x) / det;
      over = Math.hypot(u, w) < 75 && Math.hypot(u, w) > 1;
      if (over) {
        const aim = Math.atan2(u, w);
        th.t = th.t + wrap(aim - th.t);
        ph.t = 1.1 * value * (0.5 + 0.5 * Math.cos(aim)) ** 2 + 0.06;
        const deg = Math.round(((aim * 180) / Math.PI + 360) % 360);
        read.textContent = deg + "°";
      } else { th.t = th.t + wrap(REST - th.t); ph.t = 0.06; read.textContent = "rest"; }
      L.wake();
    },
    leave: () => { over = false; th.t = th.t + wrap(REST - th.t); ph.t = 0.06; read.textContent = "rest"; L.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "lanternclock",
  means: "A lantern clock: its single hand turns to point at the pointer, and the bell hammer lifts as the hand nears the hour.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[228, 178], [127, 107], [250, 210], null],
  mount,
});
