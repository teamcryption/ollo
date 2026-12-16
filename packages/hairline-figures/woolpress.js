/**
 * Wool press: a tall bale box on a skid, a fleece heaped above its open top,
 * and over it a gantry (two posts and a beam) with a ram driving a press
 * plate. The pointer, moving down the press, lowers the plate toward it and
 * the fleece squashes into the box. At rest the plate hangs high and the
 * beam is bright. The slider is the reach of the press.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen y over the press's fixed rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const BOX = 50, HI = 80, LO = 54, BEAM = 96, A0 = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.15);
  const PTS = [[-10, -6, 0], [50, 36, 0], [50, -6, 0], [-10, 36, 0], [-10, 12, BEAM + 6], [50, 18, BEAM + 6]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-10, -6, 50, 36, 4, 1.4, 0, 4);
  box(-8, 12, -3, 18, 1.5, 0.6, 4, BEAM);
  box(0, 0, 40, 30, 3, 1.4, 4, BOX);
  // the box's slats: dim seams on its two near faces
  const seams = mk("path", { class: "nf lo" }, g);
  seams.setAttribute("d", [14, 27].map((y) => "M" + P(40, y, 8).join(",") + "L" + P(40, y, BOX - 4).join(",")).concat(
    [13, 27].map((x) => "M" + P(x, 30, 8).join(",") + "L" + P(x, 30, BOX - 4).join(","))).join(""));
  const wool = mk("path", {}, g), plate = solid(g), ram = solid(g);
  box(43, 12, 48, 18, 1.5, 0.6, 4, BEAM);
  const beam = box(-10, 11, 50, 19, 3, 1, BEAM, BEAM + 6);

  function draw(t) {
    const z = lerp(HI, LO, t), pts = [];
    // the fleece: a lumpy heap from the rim up to the plate
    for (let i = 0; i <= 5; i++) {
      const h = i / 5, s = 1 - 0.18 * Math.sin(h * Math.PI) * (1 - t), dx = 3 * Math.sin(h * 5.3) * (1 - t);
      const [o] = rings(3 * s + dx, 3 * s, 37 - 3 * (1 - s) + dx, 27 - 3 * (1 - s), 8, 1);
      pts.push(...ringAt(P, o, lerp(BOX - 1, z, h)));
    }
    wool.setAttribute("d", poly(hull(pts)));
    box(1, 1, 39, 29, 3, 1.2, z, z + 3, plate);
    put(ram, prism(P, front, disc(20, 15, 3), disc(20, 15, 2.2), z + 3, BEAM));
  }
  const sp = spring(A0);
  let last = A0;
  draw(A0);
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
    return clamp(((sy - Y0) / (Y1 - Y0)) * 1.4, 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? A0 : A0 + (t - A0) * reach;
    beam.sil.classList.toggle("hi", t < 0);
    plate.sil.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(40 + clamp(sp.t, 0, 1) * 140) + " kg";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "woolpress",
  means: "A wool press: the pointer lowers the press plate on its ram, squashing the heaped fleece down into the bale box.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[200, 100], [200, 170], [200, 235], null],
  mount,
});
