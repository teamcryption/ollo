/**
 * Can seamer: a benchtop seamer, a column and arm over a base, a turntable
 * holding a can with its lid set on top, a chuck hanging from the arm, two
 * seaming rollers on posts either side and a hand lever on the column. The
 * nearer the pointer comes to the lid, the further the lever pulls down: the
 * chuck lowers onto the lid and the rollers close in on the seam. At rest the
 * chuck is up, the rollers open and the power light bright. The slider is
 * the reach.
 *
 * The pattern: one value from the pointer's distance, on a spring.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt,
  disposer, flatDot, mk, place, pointer, put, register, solid, spring, stepS, unproj,
} = HL;

const CX = 32, CY = 22, ARM = 64, LIDZ = 31.5, CUP = 46, OPEN = 8;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, 0], [56, 44, 0], [56, 0, 0], [0, 44, 0], [4, 16, 72], [42, 28, 72], [14, 44, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (s, x, y, r, z0, z1, b = 1) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(0, 0, 56, 44, 0, 6, 6, 1.6);
  box(4, 16, 14, 28, 6, ARM, 3, 1);
  box(4, 16, 42, 28, ARM, 72, 4, 1.2);
  const led = flatDot(g, C, 1.6, "dot");
  place(led, P(46, 44, 3));
  cyl(solid(g), CX, CY, 14, 6, 9, 1.6);
  cyl(solid(g), CX, CY, 9, 9, LIDZ - 1.5, 1);
  cyl(solid(g), CX, CY, 10, LIDZ - 1.5, LIDZ, 1.2);
  // the chuck: a shaft from the arm and a head that comes down onto the lid
  const shaft = solid(g), head = solid(g);
  // the rollers, each on its post, either side of the can across the view
  const rollers = [-1, 1].map((sd) => ({ sd, post: solid(g), wheel: solid(g) }));
  // the lever on the column's near face, and its knob
  const lever = mk("path", { class: "sil" }, g);

  let last = NaN;
  function draw(t) {
    if (Math.abs(t - last) < 0.002) return;
    last = t;
    const cz = lerp(CUP, LIDZ, t);
    cyl(shaft, CX, CY, 2.6, cz + 6, ARM, 0.8);
    cyl(head, CX, CY, 8, cz, cz + 6, 1.2);
    for (const r of rollers) {
      const e = 9 + 3.5 + lerp(OPEN, 0.3, t), x = CX + r.sd * e * Math.SQRT1_2, y = CY - r.sd * e * Math.SQRT1_2;
      cyl(r.post, x, y, 1.3, 6, 26, 0.5);
      cyl(r.wheel, x, y, 3.5, 26, 33, 1);
    }
    const a = lerp(0.6, -0.5, t), tx = 9, ty = 28 + 18 * Math.cos(a), tz = 52 + 18 * Math.sin(a);
    lever.setAttribute("d", poly(hull([...ringAt(P, disc(9, 29, 1.5, 12), 52), ...ringAt(P, disc(tx, ty, 1.5, 12), tz), ...ringAt(P, disc(tx, ty, 3, 16), tz - 1.5), ...ringAt(P, disc(tx, ty, 3, 16), tz + 1.5)])));
  }

  const s = spring(0);
  const B = register(stage, (dt) => { const mv = stepS(s, dt); draw(clamp(s.x, 0, 1)); return mv; });
  bag.add(B.unregister);

  const lid = P(CX, CY, LIDZ);
  let act = null;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -14 || x > 70 || y < -24 || y > 60) return leave();
    s.t = clamp(1.25 - Math.hypot(sx - lid[0], sy - lid[1]) / 120, 0, 1) * reach;
    if (act !== true) { head.sil.classList.add("hi"); led.setAttribute("class", "dot off"); act = true; }
    read.textContent = Math.round(s.t * 60) + " rpm";
    B.wake();
  }
  function leave() {
    s.t = 0;
    if (act !== false) { head.sil.classList.remove("hi"); led.setAttribute("class", "dot"); act = false; }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "canseamer",
  means: "A can seamer: as the pointer nears the lid the lever pulls down, the chuck lowers onto it and the seaming rollers close in.",
  rules: [1, 3, 5, 6],
  range: [0.3, 1, 1],
  tour: [[207, 171], [200, 140], [150, 200], null],
  mount,
});
