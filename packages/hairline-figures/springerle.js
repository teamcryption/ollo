/**
 * Springerle: a carved rolling pin on a slab of dough. The pointer is where
 * the pin should roll to: it rolls across the dough on a spring, its carved
 * grooves turning as it goes, and every square it has passed is pressed into
 * the dough behind it. At rest the pin sits a third of the way along, bright.
 * The slider is how quickly the pin follows.
 *
 * The pattern: a continuous position (spotlights' spring, on one axis); the
 * hit is on the dough's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 46, DY = 26, DZ = 4, R = 8, HALF = 22, HL2 = 9, RH = 3, X0 = -32, X1 = 32, REST = -10, CELL = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-DX, -DY, 0], [DX, DY, 0], [DX, -DY, 0], [-DX, DY, 0], [0, -HALF - HL2, DZ + 2 * R], [0, HALF + HL2, DZ + 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-DX, -DY, DX, DY, 10, 1.6);
  put(solid(g), prism(P, front, dr, di, 0, DZ));
  const prints = mk("path", { class: "nf lo" }, g);
  const farH = mk("path", { class: "sil" }, g), barrel = mk("path", { class: "sil hi" }, g);
  const grooves = mk("path", { class: "nf lo" }, g), nearH = mk("path", { class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lastN = -1;

  // a round section across y, at centre x, radius r, at y
  const sect = (x, y, r) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2;
    return P(x + r * Math.cos(t), y, DZ + R + r * Math.sin(t));
  });
  const tube = (x, y0, y1, r) => poly(hull(sect(x, y0, r).concat(sect(x, y1, r))));

  function draw(x) {
    if (x === last) return;
    last = x;
    farH.setAttribute("d", tube(x, -HALF - HL2, -HALF, RH));
    barrel.setAttribute("d", tube(x, -HALF, HALF, R));
    nearH.setAttribute("d", tube(x, HALF, HALF + HL2, RH));
    // the carving: lines along the pin, turning as it rolls; the ones facing us, and the dividing rings
    const phi = x / R;
    let d = "";
    for (let k = 0; k < 8; k++) {
      const t = phi + (k / 8) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      if (0.61 * c + 0.5 * s < 0.15) continue;
      d += seg(P(x + R * c, -HALF + 1, DZ + R + R * s), P(x + R * c, HALF - 1, DZ + R + R * s));
    }
    for (const y of [-HALF / 2, 0, HALF / 2]) {
      const pts = [];
      for (let i = -10; i <= 10; i++) { const t = Math.atan2(0.5, 0.61) + (i / 10) * (Math.PI / 2); pts.push(P(x + R * Math.cos(t), y, DZ + R + R * Math.sin(t))); }
      d += "M" + pts.map((p) => p.join(",")).join("L");
    }
    grooves.setAttribute("d", d);
    const n = clamp(Math.floor((x - X0 + R) / CELL), 0, 9);
    if (n !== lastN) {
      lastN = n;
      let pd = "";
      for (let i = 0; i < n; i++) for (const y of [-HALF / 2 - 5, HALF / 2 - 5, -5]) {
        const cx = X0 - R + 1 + i * CELL;
        pd += poly(ringAt(P, rrect(cx, y + 0.5, cx + CELL - 2, y + 9.5, 1, 2), DZ));
      }
      prints.setAttribute("d", pd);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function to(x) {
    sp.t = x === null ? REST : x;
    read.textContent = x === null ? "rest" : Math.round((x - X0 + R) / 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DZ);
      to(Math.abs(y) > DY + 12 || Math.abs(x) > DX + 12 ? null : clamp(x, X0, X1));
    },
    leave: () => to(null),
  }));
  bag.add(() => svg.replaceChildren());
  to(null);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "springerle",
  means: "A carved rolling pin on dough: it rolls to where the pointer is, pressing its squares into the dough it passes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 160], [230, 170], [170, 170], null],
  mount,
});
