/**
 * Rotary kiln: a long tube laid on a slight fall toward its firing hood,
 * riding on two tyres, each tyre on a pair of rollers over a pier. The
 * pointer sets the drive: along the kiln from the feed end to the hood it
 * runs faster, and the tube turns on its tyres that far, its seams rolling
 * round on a spring. At rest it is still, the near tyre bright. The slider
 * is how far one rpm turns the tube.
 *
 * The pattern: one continuous value (a spring on an angle); the hit is the
 * pointer on a fixed plane at the tube's axis, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -85, X1 = 70, R = 13, RT = 16.5, TY = [-45, 35], V = [0.612, 0.612, 0.5];
const za = (x) => 40 - 0.07 * x;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[X0, -RT, za(X0) + RT], [X0, RT, 0], [84, -22, 0], [84, 22, 0], [84, -22, 60], [X0, -18, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // a round along x, axis on the kiln's fall: rings in the y–z plane, hulled
  const disc = (x, y, z, r) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const rod = (x0, x1, y, dz, r, cls) => {
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(disc(x0, y, za(x0) + dz, r).concat(disc(x1, y, za(x1) + dz, r)))));
    s.cr.setAttribute("class", "nf lo");
    s.cr.setAttribute("d", poly(disc(x1, y, za(x1) + dz, r - 1)));
    if (cls) s.sil.classList.add(cls);
    return s;
  };

  // piers and far rollers, then the tube in three lengths with the tyres between, near rollers, the hood
  for (const x of TY) { const [r, i] = rings(x - 8, -15, x + 8, 15, 3, 1); put(solid(g), prism(P, front, r, i, 0, za(x) - 24.5)); }
  const roller = (x, y) => rod(x - 5, x + 5, y, -18.8, 5);
  TY.forEach((x) => roller(x, -10.9));
  const spans = [[X0, TY[0]], [TY[0], TY[1]], [TY[1], X1]];
  const seams = [];
  const tyres = [];
  spans.forEach(([a, b], k) => {
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(disc(a, 0, za(a), R).concat(disc(b, 0, za(b), R)))));
    s.cr.remove();
    seams.push({ el: mk("path", { class: "nf lo" }, g), a: k ? a + 3.5 : a + 1, b: k < 2 ? b - 3.5 : b });
    if (k < 2) tyres.push(rod(TY[k] - 3.5, TY[k] + 3.5, 0, 0, RT));
  });
  TY.forEach((x) => roller(x, 10.9));
  const [hr, hi] = rings(X1 - 2, -22, 84, 22, 5, 1.2);
  put(solid(g), prism(P, front, hr, hi, 0, 60));

  // the seams: four lines along the tube, drawn only on the side we see
  const rot = spring(0);
  let last = NaN;
  function draw() {
    const a0 = Math.round(rot.x * 2) / 2;
    if (a0 === last) return;
    last = a0;
    for (const s of seams) {
      let d = "";
      for (let k = 0; k < 4; k++) {
        const a = ((a0 + k * 90 + 20) * Math.PI) / 180, cy = Math.cos(a), cz = Math.sin(a);
        if (cy * V[1] + cz * V[2] < 0.18) continue;
        d += seg(P(s.a, R * cy, za(s.a) + R * cz), P(s.b, R * cy, za(s.b) + R * cz));
      }
      s.el.setAttribute("d", d);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(rot, dt); draw(); return m; });
  bag.add(B.unregister);

  function drive(x) {
    const rpm = x == null ? 0 : clamp(0.5 + ((x - X0) / (X1 - X0)) * 3.5, 0.5, 4);
    rot.t = -rpm * 80 * gain;
    const near = x == null ? 1 : Math.abs(x - TY[0]) < Math.abs(x - TY[1]) ? 0 : 1;
    tyres.forEach((t, i) => t.sil.classList.toggle("hi", i === near));
    read.textContent = x == null ? "rest" : `${rpm.toFixed(1)} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], za(0));
      drive(x < X0 - 10 || x > X1 + 10 || Math.abs(y) > 45 ? null : clamp(x, X0, X1));
    },
    leave: () => drive(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  drive(null);
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "rotarykiln",
  means: "A rotary kiln on its tyres: the pointer along the tube sets the drive, and the kiln turns on its rollers that far.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[130, 95], [210, 138], [262, 186], null],
  mount,
});
