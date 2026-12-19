/**
 * Revolving ladder: a circus ladder balanced at its middle on an axle, the
 * axle reaching out from the top of a tall post standing on a round base. The pointer turns
 * it: the further out to one side, the steeper the ladder tips on its pivot,
 * rails straight, rungs between. At rest it leans a little off upright, its near
 * rail bright. The slider is how quickly it answers (a stiffer or softer
 * spring).
 *
 * The pattern: a continuous aim on one moving part; the hit is a fixed
 * screen band, and the ladder hangs in front of the post, far rail first.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 60, LL = 52, Y = 8, YC = 22, REST = 72, MAX = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const box = [[-18, -18, 0], [18, 18, 0], [18, -18, 0], [-18, 18, 0]];
  for (const a of [90 - MAX, 90, 90 + MAX]) for (const s of [-LL, LL]) for (const y of [YC - Y, YC + Y]) box.push([s * Math.cos(rad(a)), y, H + s * Math.sin(rad(a))]);
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const tube = (A, B, r, n = 18) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), e = d.map((v) => v / l);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((v) => v / ul);
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (const Q of [A, B]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push(P(Q[0] + c * u[0] + s * w[0], Q[1] + c * u[1] + s * w[1], Q[2] + c * u[2] + s * w[2])); }
    return poly(hull(pts));
  };

  put(solid(g), prism(P, front, circ(17, 40), circ(15.5, 40), 0, 3.5));
  mk("path", { class: "sil", d: tube([0, 0, 3.5], [0, 0, H + 2], 2.6) }, g);
  mk("path", { class: "sil", d: tube([0, -3, H], [0, YC + Y + 3, H], 2.4, 22) }, g);
  const farRail = mk("path", { class: "sil" }, g);
  const rungs = mk("path", { class: "nf sil" }, g);
  const nearRail = mk("path", { class: "sil hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const ca = Math.cos(rad(sp.x)), sa = Math.sin(rad(sp.x));
    const at = (s, y) => [s * ca, y, H + s * sa];
    farRail.setAttribute("d", tube(at(-LL, YC - Y), at(LL, YC - Y), 1.6));
    nearRail.setAttribute("d", tube(at(-LL, YC + Y), at(LL, YC + Y), 1.6));
    let d = "";
    for (let s = -LL + 4; s <= LL - 4; s += 9.6) if (Math.abs(s) > 3) d += seg(P(...at(s, YC - Y)), P(...at(s, YC + Y)));
    rungs.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pts = box.map((q) => P(...q)), bx0 = Math.min(...pts.map((p) => p[0])) - 12, bx1 = Math.max(...pts.map((p) => p[0])) + 12;
  const by0 = Math.min(...pts.map((p) => p[1])) - 12, by1 = Math.max(...pts.map((p) => p[1])) + 12, cx = P(0, 0, H)[0];
  function set(f) {
    const deg = f == null ? REST : 90 + Math.round(f * MAX);
    sp.t = deg;
    read.textContent = f == null ? "rest" : deg - 90 + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => (x < bx0 || x > bx1 || y < by0 || y > by1 ? set(null) : set(clamp((x - cx) / ((bx1 - bx0) / 2 - 20), -1, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "revolvingladder",
  means: "A circus ladder balanced on a post: the further the pointer reaches to one side, the steeper the ladder tips on its pivot.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[125, 100], [280, 150], [230, 160], null],
  mount,
});
