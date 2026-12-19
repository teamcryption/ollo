/**
 * Incinerator: a garden incinerator bin, a round drum with a rolled bead and
 * three vent holes at its foot, a conical shoulder, a short chimney and a
 * coolie-hat lid held over it. The pointer is where the draught pulls: the
 * lid lifts, and the smoke rises from under it and leans toward the pointer,
 * the puffs growing the nearer it is. At rest the lid sits ajar, bright, and
 * a thin wisp drifts back. The slider is how far the smoke reaches.
 *
 * The pattern: a continuous aim (terrain's spring); the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 30, HB = 38, RN = 8, ZS = 62, ZC = 76, N = 4, REST = [-16, -24];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-28, -28, ZC + 54], [28, 28, ZC + 54]], 200, 168);
  const P = proj(C), front = facing(C), S = 2.0;
  const g = mk("g", {}, svg);

  // the drum, its rolled bead and vent holes, the shoulder and the chimney
  put(solid(g), prism(P, front, circ(RB, 56), circ(RB - 2, 56), 0, HB));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RB, 56), front), HB - 5)) }, g);
  const vents = [25, 45, 65].map((a) => {
    const c = P(RB * Math.cos(a * Math.PI / 180), RB * Math.sin(a * Math.PI / 180), 9);
    return poly(Array.from({ length: 14 }, (_, i) => [c[0] + 2.6 * Math.cos(i / 14 * 6.283), c[1] + 3.2 * Math.sin(i / 14 * 6.283)]));
  });
  mk("path", { class: "nf lo", d: vents.join("") }, g);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(RB, 56), HB).concat(ringAt(P, circ(RN + 3, 28), ZS)))) }, g);
  put(solid(g), prism(P, front, circ(RN, 28), circ(RN - 1.6, 28), ZS - 1, ZC));
  const rod = mk("path", { class: "nf lo" }, g);
  const lid = mk("path", { class: "sil" }, g), brim = mk("path", { class: "nf lo" }, g);
  const puffs = [], pg = mk("g", {}, g);
  for (let i = 0; i < N; i++) puffs[i] = mk("path", {}, pg);
  let fwd = null;

  const tx = spring(REST[0]), ty = spring(REST[1]), lift = spring(3), str = spring(0.2);
  let last = "", over = false;

  function draw() {
    const key = [tx.x, ty.x, lift.x, str.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const z0 = ZC + 2 + lift.x;
    rod.setAttribute("d", open([P(0, 0, ZC - 2), P(0, 0, z0)]));
    lid.setAttribute("d", poly(hull(ringAt(P, circ(13, 32), z0).concat(ringAt(P, circ(13, 32), z0 + 1.5), ringAt(P, circ(2.5, 12), z0 + 7)))));
    brim.setAttribute("d", open(ringAt(P, run(circ(11.5, 32), front), z0 + 2.2)));
    const f = tx.x + ty.x > 0;
    if (f !== fwd) { fwd = f; (f ? puffs : puffs.slice().reverse()).forEach((el) => pg.appendChild(el)); }
    puffs.forEach((el, i) => {
      const s = (i + 1) / N, c = P(tx.x * s, ty.x * s, z0 + 8 + 30 * s), r = (2.6 + 2.4 * i) * (0.45 + 0.55 * str.x) * S;
      el.setAttribute("d", poly(Array.from({ length: 24 }, (_, j) => [c[0] + r * Math.cos(j / 24 * 6.283), c[1] + r * Math.sin(j / 24 * 6.283)])));
    });
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const sp of [tx, ty, lift, str]) m = stepS(sp, dt) || m;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let k = 0.2;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), cap = Math.min(1, (34 * reach) / (r || 1));
      over = r < 110;
      if (over) { k = clamp(1 - r / 130, 0.31, 1); tx.t = x * cap; ty.t = y * cap; }
    } else over = false;
    if (!over) { tx.t = REST[0]; ty.t = REST[1]; k = 0.2; }
    str.t = k;
    lift.t = over ? 4 + 12 * k : 3;
    lid.classList.toggle("hi", !over);
    puffs[N - 1].classList.toggle("hi", over);
    read.textContent = over ? Math.round(180 + 520 * k) + "°C" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "incinerator",
  means: "A garden incinerator: the chimney lid lifts and the smoke rises from under it, leaning toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.85, 1.1],
  tour: [[200, 300], [110, 250], [290, 250], null],
  mount,
});
