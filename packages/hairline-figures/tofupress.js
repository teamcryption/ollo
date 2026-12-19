/**
 * Tofu press: a board with two posts and a crossbar, a screw through the
 * crossbar with a T-handle on top, and under it a press plate on a block of
 * curds standing in an open mold. The pointer, moving down the press, turns
 * the handle and the screw drives the plate down, squeezing the curds lower
 * in the mold. At rest the curds stand tall and the handle is bright. The
 * slider is the reach of the press.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen y over the press's fixed rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const SX = 24, SY = 20, HI = 28, LO = 20, HL_ = 10, A0 = 0.3, TURNS = 1.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.9);
  const PTS = [[0, 0, 0], [48, 40, 0], [48, 0, 0], [0, 40, 0], [0, 16, 62], [48, 24, 62], [SX - 11, SY - 11, 70], [SX + 11, SY + 11, 70]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.5) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  box(0, 0, 48, 40, 6, 1.5, 0, 4);
  box(2, 18, 6, 22, 1.5, 0.6, 4, 60);
  box(8, 6, 40, 34, 3, 1.2, 4, 18);
  const curds = solid(g), plate = solid(g), lower = solid(g);
  box(42, 18, 46, 22, 1.5, 0.6, 4, 60);
  box(0, 16, 48, 24, 3, 1, 56, 62);
  cyl(solid(g), SX, SY, 1.6, 62, 70);
  const handle = mk("path", { class: "sil" }, g);
  cyl(solid(g), SX, SY, 2.6, 66, 70.5, 0.8);

  function draw(t) {
    const z = lerp(HI, LO, t);
    box(10, 8, 38, 32, 2.5, 1, 17.5, z, curds);
    box(9, 7, 39, 33, 3, 1, z, z + 3, plate);
    cyl(lower, SX, SY, 1.6, z + 3, 56);
    const a = A0 + t * TURNS * Math.PI, ca = HL_ * Math.cos(a), sa = HL_ * Math.sin(a);
    handle.setAttribute("d", poly(hull([67, 69.5].flatMap((h) => ringAt(P, disc(SX + ca, SY + sa, 1.5, 12), h).concat(ringAt(P, disc(SX - ca, SY - sa, 1.5, 12), h))))));
  }
  const sp = spring(0);
  let last = 0;
  draw(0);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen y down the press's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sy - Y0) / (Y1 - Y0) * 1.3, 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? 0 : t * reach;
    handle.classList.toggle("hi", t < 0);
    plate.sil.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(lerp(HI, LO, sp.t) - 4) * 2 + " mm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "tofupress",
  means: "A screw tofu press: the pointer turns the T-handle and the plate presses down, squeezing the curds in the mold.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[200, 110], [200, 165], [205, 230], null],
  mount,
});
