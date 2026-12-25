/**
 * Ultrasound scan: an examination couch with a pillow, and behind it an
 * ultrasound cart (casters, column, console with keys, screen showing the
 * scan fan) whose jointed arm holds the probe down on the couch. The pointer's
 * place along the couch glides the probe there: the arm folds and opens at its
 * elbow and the scan line on the screen follows. The probe is the bright mark.
 * The slider is how quickly the probe follows.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS, unproj, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const D = Math.PI / 180, S = 2.75, PAD = 30, ZA = 50, SH = [2, -34], L1 = 26, REST = 8, X0 = -28, X1 = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-40, -48, 0], [40, 12, 0], [-40, 12, 0], [40, -48, 0], [-8, -45, 72], [36, -20, ZA]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (r, cx, cy, z, n = 20) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));
  const cyl = (s, cx, cy, r0, z0, r1, z1) => { s.sil.setAttribute("d", poly(hull(ring(r0, cx, cy, z0).concat(ring(r1, cx, cy, z1))))); return s; };
  const bar = (s, a, b, z) => s.sil.setAttribute("d", poly(hull([...ring(2.2, a[0], a[1], z, 14), ...ring(2.2, a[0], a[1], z - 3, 14), ...ring(2.2, b[0], b[1], z, 14), ...ring(2.2, b[0], b[1], z - 3, 14)])));

  // the cart: casters, base, column, console with keys, screen facing the couch
  for (const [x, y] of [[-16, -44], [0, -44], [-16, -30], [0, -30]]) place(flatDot(g, C, 1.5, "dot off"), P(x, y, 0));
  box(-18, -46, 2, -28, 2, 6, 3, 1);
  cyl(solid(g), -8, -37, 2.6, 6, 2.6, 40);
  const con = box(-20, -46, 4, -28, 40, 45, 3, 1.2);
  const keys = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) keys.push(poly(ring(1, -14 + i * 4.5, -36 + j * 4, 45, 10)));
  mk("path", { class: "nf lo", d: keys.join("") }, con.g);
  const scr = box(-18, -46, 0, -43, 47, 70, 2, 0.8);
  const fan = [], AP = [-9, 67], R = 17;
  for (let k = -6; k <= 6; k++) { const a = k * 6 * D; fan.push(P(AP[0] + R * Math.sin(a), -43, AP[1] - R * Math.cos(a))); }
  mk("path", { class: "nf lo", d: open([fan[0], P(AP[0], -43, AP[1]), fan[12]]) + open(fan) }, scr.g);
  const scan = mk("path", { class: "nf lo" }, scr.g);
  box(-16, -45, 0, -43, 45, 47, 1, 0.4);
  // the couch: base, pedestal, frame, pad and pillow
  box(-26, -8, 26, 6, 0, 5, 3, 1);
  box(-8, -5, 8, 3, 5, 22, 2, 0.8);
  box(-38, -12, 38, 10, 22, 26, 3, 1.2);
  box(-26, -11, 37, 9, 26, PAD, 4, 1.4);
  box(-37, -9, -27, 7, 26, PAD + 4, 4, 1.3);
  // the arm: shoulder knuckle on the cart, two links, the probe
  cyl(solid(g), SH[0], SH[1], 3.4, 45, 3.4, ZA + 1);
  const up = solid(g), fore = solid(g), elbow = solid(g), rod = solid(g), probe = solid(g);
  probe.sil.classList.add("hi");

  const px = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const x = px.x;
    if (Math.abs(x - last) < 0.03) return;
    last = x;
    const H = [x, -1], dx = H[0] - SH[0], dy = H[1] - SH[1], d = Math.hypot(dx, dy);
    const h = Math.sqrt(Math.max(0, L1 * L1 - (d / 2) ** 2)), E = [SH[0] + dx / 2 + (dy / d) * h, SH[1] + dy / 2 - (dx / d) * h];
    bar(up, SH, E, ZA);
    bar(fore, E, H, ZA);
    cyl(elbow, E[0], E[1], 3, ZA - 4, 3, ZA + 1);
    cyl(rod, H[0], H[1], 1.1, PAD + 10, 1.1, ZA - 2);
    cyl(probe, H[0], H[1], 2.4, PAD + 0.5, 3.6, PAD + 11);
    const a = clamp((x - X0) / (X1 - X0), 0, 1) * 72 - 36;
    scan.setAttribute("d", open([P(AP[0], -43, AP[1]), P(AP[0] + R * Math.sin(a * D), -43, AP[1] - R * Math.cos(a * D))]));
  }
  const B = register(stage, (dt) => { const m = stepS(px, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    px.t = x === null ? REST : x;
    read.textContent = x === null ? "rest" : Math.round(px.t - X0 + 8) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PAD);
      set(x < -42 || x > 42 || y < -16 || y > 16 ? null : clamp(x, X0, X1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { px.k = 100 * v; px.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "medicalimaging",
  means: "An ultrasound couch and cart: the pointer's place along the couch glides the probe there on its jointed arm, and the scan line follows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 166], [216, 208], [175, 188], null],
  mount,
});
