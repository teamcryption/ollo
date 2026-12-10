/**
 * Hog oiler: a skid with two end posts, between them a long grooved roller
 * at a hog's shoulder height, and on a cross plate over the posts an oil
 * drum with a feed pipe down to the roller. The pointer, moving along the
 * roller, turns it toward itself, its grooves rolling round. At rest the
 * roller sits a little turned and the drum's cap is bright. The slider is
 * the reach of the turn.
 *
 * The pattern: one continuous angle on a spring, read from the pointer's
 * screen x over the oiler's fixed rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const RZ = 22, RR = 8, RX = 29, GROOVES = 8, A0 = 0.5, TURN = 2.6 * Math.PI;
const VIEW = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.25);
  const PTS = [[-42, -16, 0], [42, 16, 0], [42, -16, 0], [-42, 16, 0], [0, -18, 96], [0, 18, 96], [-18, 0, 96], [18, 0, 96]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.6) => { put(s, prism(P, front, disc(x, y, r, 40), disc(x, y, r - b, 40), z0, z1)); return s; };

  box(-42, -16, 42, 16, 5, 1.5, 0, 4);
  box(-37, -4, -31, 4, 2, 0.8, 4, 46);
  cyl(solid(g), 0, -2, 1.6, RZ + RR - 1, 46);
  // the roller: an axle-borne tube along x, its grooves drawn by the turn
  const ring = (x, r, t) => P(x, -r * Math.cos(t), RZ + r * Math.sin(t));
  const around = (x, r, n = 32) => Array.from({ length: n }, (_, i) => ring(x, r, (i / n) * Math.PI * 2));
  mk("path", { class: "sil", d: poly(hull(around(-RX, RR).concat(around(RX, RR)))) }, g);
  const roller = g.lastChild, grooves = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf lo", d: poly(around(RX, RR)) }, g);
  box(31, -4, 37, 4, 2, 0.8, 4, 46);
  box(-40, -10, 40, 10, 3, 1, 46, 50);
  cyl(solid(g), 0, 0, 18, 50, 90, 1.4);
  const cap = cyl(solid(g), 6, 6, 3, 90, 93.5, 0.8);

  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const d = [];
    for (let k = 0; k < GROOVES; k++) {
      const t = a + (k / GROOVES) * Math.PI * 2;
      if (-Math.cos(t) * VIEW[1] + Math.sin(t) * VIEW[2] < 0.12) continue;
      d.push("M" + ring(-RX + 3, RR, t).join(",") + "L" + ring(RX - 3, RR, t).join(","));
    }
    grooves.setAttribute("d", d.join(""));
  }
  const sp = spring(A0);
  draw(A0);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen x along the oiler's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0) / (X1 - X0), 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? A0 : A0 + t * TURN * reach;
    cap.sil.classList.toggle("hi", t < 0);
    roller.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round((sp.t - A0) * 6) + " ml";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "hogoiler",
  means: "A hog oiler: a grooved roller between two posts under an oil drum, turning toward the pointer as it moves along it.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[232, 201], [150, 200], [265, 240], null],
  mount,
});
