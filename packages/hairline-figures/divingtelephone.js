/**
 * Diving telephone: the surface set for talking to a diver, a wooden case
 * with two bell gongs and a clapper on its face, a volume meter under them,
 * a magneto crank on its end and the handset resting in a cradle on its lid.
 * The pointer is how hard the crank is turned, read along the case: the
 * crank turns on a spring, the clapper rocks and the meter's needle rises.
 * At rest the crank is part-way round and the needle, bright, sits low.
 * The slider is how quickly the crank answers (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring); the hit is on a fixed
 * plane through the case, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 26, BY = 16, BH = 36, FY = BY + 0.2, CX = BX + 0.2, CZ = 20, CR = 11, REST = 0.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-25, -6, 44], [25, 6, 44], [CX + 8, CR, CZ], [CX + 8, -CR, CZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const fp = (x, z) => P(x, FY, z);
  const fring = (x, z, r, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return fp(x + r * Math.cos(t), z + r * Math.sin(t)); });

  // the case and its face: two gongs, the clapper between them, the volume meter
  const [br, bi] = rings(-BX, -BY, BX, BY, 4, 1.3);
  const box = solid(g);
  put(box, prism(P, front, br, bi, 0, BH));
  mk("path", { class: "nf lo", d: seg(fp(-BX + 2, 4), fp(BX - 2, 4)) }, box.g);
  for (const x of [-12, 12]) {
    mk("path", { d: poly(fring(x, 26, 7.5, 32)) }, g);
    mk("path", { class: "nf lo", d: poly(fring(x, 26, 3.4, 18)) + poly(fring(x, 26, 0.8, 8)) }, g);
  }
  const clapper = mk("path", { class: "nf" }, g);
  let arc = [];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); arc.push(fp(7.5 * Math.cos(a), 9 + 7.5 * Math.sin(a))); }
  let ticks = "";
  for (let k = 0; k <= 4; k++) { const a = Math.PI * (1 - k / 4); ticks += seg(fp(5.8 * Math.cos(a), 9 + 5.8 * Math.sin(a)), fp(7.5 * Math.cos(a), 9 + 7.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(arc) + ticks }, g);
  const needle = mk("path", { class: "nf hi" }, g);

  // the handset in its cradle on the lid: far cup, forks and bar, near cup
  const part = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  part(-25, -5.5, -14, 5.5, 5.5, 1.2, BH + 2, BH + 8);
  part(-11, -4, -7, 4, 1.5, 0.6, BH, BH + 3);
  part(7, -4, 11, 4, 1.5, 0.6, BH, BH + 3);
  part(-15, -2.6, 15, 2.6, 2.6, 0.8, BH + 3, BH + 6.5);
  part(14, -5.5, 25, 5.5, 5.5, 1.2, BH + 2, BH + 8);

  // the crank on the end toward us: hub, arm and knob, turning in the y–z plane
  const hub = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(CX, 3 * Math.cos(t), CZ + 3 * Math.sin(t)); });
  mk("path", { d: poly(hub) }, g);
  const crank = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const p = sp.x;
    if (p === last) return;
    last = p;
    const th = 1.1 + p * Math.PI * 4, y = CR * Math.cos(th), z = CZ + CR * Math.sin(th);
    const knob = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(CX + 8, y + 2.2 * Math.cos(t), z + 2.2 * Math.sin(t)); });
    crank.setAttribute("d", seg(P(CX, 0, CZ), P(CX, y, z)) + seg(P(CX, y, z), P(CX + 8, y, z)) + poly(knob));
    const tilt = 0.45 * Math.sin(th * 2) * clamp(p * 2, 0, 1), cx = 5.5 * Math.sin(tilt), cz = 20 + 5.5 * Math.cos(tilt);
    clapper.setAttribute("d", seg(fp(0, 20), fp(cx, cz)) + poly(fring(cx, cz, 1.4, 10)));
    const a = Math.PI * (1 - clamp(p, 0, 1) * 0.9 - 0.05);
    needle.setAttribute("d", seg(fp(0, 9), fp(6.6 * Math.cos(a), 9 + 6.6 * Math.sin(a))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(40 + over * 60) + " dB";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BH / 2);
      over = Math.abs(x) > 52 || Math.abs(y) > 44 ? null : Math.round(clamp((x + 34) / 68, 0, 1) * 40) / 40;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "divingtelephone",
  means: "A diver's surface telephone: the pointer turns the crank, the clapper rings the gongs and the volume needle rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[137, 109], [255, 167], [251, 215], null],
  mount,
});
