/**
 * Tissue embedder: a bench console with a tall heated paraffin tank at the
 * back, a lidded top with a knob, a dispenser head overhanging the cold
 * plate, and a steel base mould under its nozzle. The pointer is how far
 * toward the mould the hand has come: paraffin runs from the nozzle and the
 * mould fills on a spring, while the tank's sight level falls. At rest the
 * mould holds a little, its surface bright. The slider is the fullest fill.
 *
 * The pattern: a continuous reach on one axis (spotlights' spring); the hit
 * is on the plane of the cold plate, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 14, MX0 = -18, MX1 = 14, MY0 = 2, MY1 = 24, MD = 12, NX = -2, NY = 10, REST = 0.2, DROP = 12;
const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-44, -34, 0], [36, 34, 0], [36, -34, 0], [-44, 34, 0], [-12, -22, 66]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-44, -34, 36, 34, 8, 2);
  put(solid(g), prism(P, front, cr, ci, 0, ZT));
  // the tank, its lid and knob, its sight slot
  const [tr, ti] = rings(-38, -30, 14, -6, 5, 1.6);
  put(solid(g), prism(P, front, tr, ti, ZT, 58));
  const [lr, li] = rings(-40, -32, 16, -4, 6, 1.6);
  put(solid(g), prism(P, front, lr, li, 58, 62));
  const [kr, ki] = rings(-16, -21, -8, -13, 4, 1);
  put(solid(g), prism(P, front, kr, ki, 62, 66));
  const slot = [[-32, 22], [-26, 22], [-26, 52], [-32, 52]].map(([x, z]) => P(x, -6, z));
  mk("path", { d: poly(slot), class: "nf lo" }, g);
  const sight = mk("path", { class: "nf" }, g);
  // the dispenser head and its nozzle, pressed down as it pours
  const [hr, hi] = rings(NX - 7, -6, NX + 7, NY + 5, 3, 1.2);
  const [nr, ni] = rings(NX - 2.5, NY - 2.5, NX + 2.5, NY + 2.5, 2.5, 0.8);
  const headS = solid(g), nozS = solid(g);
  // the mould: cavity floor, fill, then its rim with the opening cut out
  const [mo] = rings(MX0, MY0, MX1, MY1, 3, 1);
  const inner = rrect(MX0 + 2.5, MY0 + 2.5, MX1 - 2.5, MY1 - 2.5, 1.5, 4);
  mk("path", { d: poly(ringAt(P, inner, ZT + 1)), class: "fo" }, g);
  const disc1 = rrect(NX - 1, NY - 1, NX + 1, NY + 1, 1, 4), stream = mk("path", { class: "sil" }, g), fill = mk("path", { class: "hi" }, g);
  const sil = hull(ringAt(P, mo, ZT).concat(ringAt(P, mo, ZT + MD)));
  let hole = ringAt(P, inner, ZT + MD);
  if (Math.sign(area(hole)) === Math.sign(area(sil))) hole = hole.reverse();
  mk("path", { d: poly(sil) + " " + poly(hole), class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN, over = null;
  function draw() {
    const t = Math.round(sp.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    const z = ZT + 1.5 + (MD - 2.5) * t, h = 52 - DROP * t;
    put(headS, prism(P, front, hr, hi, h, h + 7));
    put(nozS, prism(P, front, nr, ni, h - 6, h));
    fill.setAttribute("d", poly(ringAt(P, inner, z)));
    stream.setAttribute("d", t > REST + 0.02 ? poly(hull(ringAt(P, disc1, h - 6).concat(ringAt(P, disc1, z)))) : "");
    sight.setAttribute("d", seg(P(-32, -6, 50 - 32 * t), P(-26, -6, 50 - 32 * t)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0, MAX);
    read.textContent = over === null ? "rest" : Math.round(sp.t * 8) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      over = Math.abs(x) > 80 || Math.abs(y) > 70 ? null : clamp((x + y + 30) / 70, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { MAX = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "embedder",
  means: "A tissue embedder: the dispenser presses down and paraffin fills the mould as the pointer comes toward it.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[196, 176], [187, 219], [212, 236], null],
  mount,
});
