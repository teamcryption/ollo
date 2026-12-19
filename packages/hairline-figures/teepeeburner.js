/**
 * Teepee burner: a sheet-steel cone on a ring footing, panel seams and a
 * band round it, a stoking door at its foot, a conveyor running up into its
 * side, and a mesh dome on its top. The pointer stokes the fire by how high it
 * is: the sparks climb out of the dome and light, and the dome takes the
 * bright from the door. At rest it smoulders. The slider is how quickly.
 *
 * The pattern: a continuous level on a spring; the hit is the pointer's height
 * against the cone's resting axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, hull, open, place, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 40, RT = 14, ZB = 4, ZH = 84, N = 7, REST = 0.18;
const r = (z) => RB - ((RB - RT) * (z - ZB)) / (ZH - ZB);
const deg = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-42, -42, 0], [42, 42, 0], [42, -42, 0], [-42, 42, 0], [0, -100, 0], [0, 0, 130]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const on = (a, rr, z) => P(rr * Math.cos(a), rr * Math.sin(a), z);

  // the conveyor, behind the cone, rising into its far side
  const beam = [];
  for (const [y, z] of [[-100, 0], [-20, 58]]) for (const [dx, dy] of [[-6, -3], [6, -3], [6, 3], [-6, 3]]) beam.push(P(dx, y + dy, z + 2), P(dx, y + dy, z + 6));
  const conv = solid(g);
  conv.sil.setAttribute("d", poly(hull(beam)));
  conv.cr.setAttribute("d", seg(P(0, -97, 6), P(0, -23, 64)) + seg(P(0, -70, 0), P(0, -70, 23)));
  // footing and cone, its seams and band
  put(solid(g), prism(P, front, circ(RB + 2, 48), circ(RB + 0.8, 48), 0, ZB));
  const cone = solid(g);
  cone.sil.setAttribute("d", poly(hull(ringAt(P, circ(RB, 48), ZB).concat(ringAt(P, circ(RT, 32), ZH)))));
  cone.cr.setAttribute("d", [5, 25, 65, 85].map((d) => seg(on(deg(d), RB, ZB), on(deg(d), RT, ZH))).join("") + open(ringAt(P, run(circ(r(44), 48), front), 44)));
  // the door, low on the near side
  const door = [], a0 = deg(34), a1 = deg(56);
  for (let i = 0; i <= 6; i++) door.push(on(a0, r(6 + i * 3), 6 + i * 3));
  for (let i = 1; i < 8; i++) { const a = a0 + ((a1 - a0) * i) / 8, z = 24 + 3 * Math.sin((Math.PI * i) / 8); door.push(on(a, r(z), z)); }
  for (let i = 6; i >= 0; i--) door.push(on(a1, r(6 + i * 3), 6 + i * 3));
  const doorEl = mk("path", { class: "nf", d: poly(door) }, g);
  // the mesh dome
  const cap = solid(g), lv = [[RT, ZH], [RT, 90], [10, 97], [5, 100]];
  cap.sil.setAttribute("d", poly(hull(lv.flatMap(([rr, z]) => ringAt(P, circ(rr, 32), z)))));
  cap.cr.setAttribute("d", [-15, 15, 45, 75, 105].map((d) => open(lv.map(([rr, z]) => on(deg(d), rr, z)))).join("") + open(ringAt(P, run(circ(RT, 32), front), 90)));
  const sparks = Array.from({ length: N }, () => flatDot(g, C, 1.3, "dot off"));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    const h = (last = sp.x);
    sparks.forEach((el, i) => {
      const a = i * 2.39 + 0.5, rr = 3 + (i % 3) * 3.5;
      place(el, on(a, rr, 102 + h * (5 + i * 3.2) + (i % 2) * 2));
      el.setAttribute("class", h * N > i + 0.5 ? "dot m" : "dot off");
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx, y0] = P(0, 0, 0), y1 = P(0, 0, 110)[1];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 100 || sy > y0 + 50 || sy < y1 - 30) return null;
    return clamp((y0 - sy) / (y0 - y1), 0, 1);
  }
  function aim(h) {
    sp.t = h ?? REST;
    doorEl.setAttribute("class", h === null ? "nf hi" : "nf lo");
    cap.sil.classList.toggle("hi", h !== null);
    read.textContent = h === null ? "rest" : Math.round(300 + h * 600) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "teepeeburner",
  means: "A teepee burner: the higher the pointer, the hotter the fire; sparks climb out of the mesh dome, which takes the bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[189, 240], [189, 160], [189, 85], null],
  mount,
});
