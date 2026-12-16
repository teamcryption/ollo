/**
 * Roller printer: a big pressure bowl in a cradle, an engraved roller riding
 * on its far shoulder, and the printed cloth running down off the bowl along a
 * table. The pointer's place along the table is how much cloth has fed out:
 * the cloth runs out to it on a spring, its printed stripes with it, and the
 * engraved roller turns to match. At rest the engraved roller is bright.
 * The slider is the longest run.
 *
 * The pattern: a continuous feed (terrain's spring, on one length); the hit is
 * on the table's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 20, BZ = 30, ER = 7, EA = (125 * Math.PI) / 180, Y0 = 0, Y1 = 46, TZ = 26, TX = 24, TX1 = 146;
const EX = (BR + ER) * Math.cos(EA), EZ = BZ + (BR + ER) * Math.sin(EA), MAXL = 112, REST = 44, PITCH = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let longest = value;
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[-36, -10, 0], [TX1 + 4, 56, 0], [-36, 56, 0], [TX1 + 4, -10, 0], [EX, Y0, EZ + ER], [0, Y1, BZ + BR]], 200, 168);
  const P = proj(C), front = facing(C);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const ring = (x, z, r, y) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const cyl = (s, x, z, r, y0, y1) => { put(s, { sil: poly(hull(ring(x, z, r, y0).concat(ring(x, z, r, y1)))), crease: poly(ring(x, z, r * 0.4, y1 + 0.2)) }); return s; };
  const g = mk("g", {}, svg);
  box(g, -36, -10, TX1 + 4, 56, 0, 4, 6, 2);
  const roller = cyl(solid(g), EX, EZ, ER, Y0 + 3, Y1 - 3);
  const cuts = mk("path", { class: "nf lo" }, g);
  box(g, -16, Y0 - 2, 16, Y1 + 2, 4, 14, 3, 1.2);
  cyl(solid(g), 0, BZ, BR, Y0, Y1);
  box(g, TX, Y0 - 2, TX1, Y1 + 2, 4, TZ, 4, 1.6);
  // the cloth, down off the bowl onto the table
  const a = [14, BZ + 14.2], b = [TX + 3, TZ + 0.5];
  mk("path", { d: poly([P(a[0], Y0 + 3, a[1]), P(a[0], Y1 - 3, a[1]), P(b[0], Y1 - 3, b[1]), P(b[0], Y0 + 3, b[1])]) }, g);
  const cloth = solid(g), stripes = mk("path", { class: "nf lo" }, g);

  const L = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(L.x * 10) / 10;
    if (v === last) return;
    last = v;
    const x1 = b[0] + v, [cr, ci] = rings(b[0], Y0 + 3, x1, Y1 - 3, 1.5, 0.6);
    put(cloth, prism(P, front, cr, ci, TZ, TZ + 0.8));
    let d = "";
    for (let x = x1 - 7; x > b[0] + 2; x -= PITCH) d += seg(P(x, Y0 + 9, TZ + 0.8), P(x - 5, Y1 - 9, TZ + 0.8));
    stripes.setAttribute("d", d);
    const th = -v / ER;
    let c = "";
    for (let k = 0; k < 3; k++) {
      const t = th + (k * 2 * Math.PI) / 3, n = [Math.cos(t), Math.sin(t)];
      if (0.61 * n[0] + 0.5 * n[1] < 0.15) continue;
      c += seg(P(EX + ER * n[0], Y0 + 5, EZ + ER * n[1]), P(EX + ER * n[0], Y1 - 5, EZ + ER * n[1]));
    }
    cuts.setAttribute("d", c);
  }
  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    const over = x !== null;
    L.t = over ? clamp(x - b[0], 12, MAXL * longest) : REST;
    roller.sil.classList.toggle("hi", !over);
    cloth.sil.classList.toggle("hi", over);
    read.textContent = over ? (L.t / 40).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      set(y < -24 || y > 70 || x < -30 || x > TX1 + 20 ? null : x);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { longest = v; }, destroy: bag.dispose };
}

hairline({
  name: "rollerprinter",
  means: "A roller printing machine: the printed cloth feeds out along the table to the pointer, and the engraved roller turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[200, 165], [253, 190], [290, 210], null],
  mount,
});
