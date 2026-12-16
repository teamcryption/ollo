/**
 * Wheel and axle: a big spoked wheel with a crank handle on the end of a
 * rope drum, the drum carried by two posts on a plank, a weight hanging from
 * the rope. The pointer is a height: the weight rises or falls toward it on
 * a spring, and the wheel turns with it, many degrees for every unit of lift.
 * The read-out gives the lift in cm. At rest the weight hangs a little off
 * the plank, bright. The slider is how quickly the machine follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's height against the rope's rest line, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 62, RD = 5, R = 24, WX = 16, WT = 3, RX = -18, RY = RD, WR = 6, WH = 11;
const ZLO = 5, ZHI = 38, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-40, -14, 0], [30, 14, 0], [30, -14, 0], [-40, 14, 0], [WX, 0, H + R], [WX, R, H], [WX, -R, H], [WX, 0, H - R], [WX + 12, 0, H + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a circle standing in the plane x = xc, centred on the axle
  const ringX = (xc, r, n = 32, y0 = 0, z0 = H, a0 = 0, a1 = Math.PI * 2) =>
    Array.from({ length: n }, (_, i) => { const t = a0 + ((a1 - a0) * i) / (n - (a1 - a0 < 6.28 ? 1 : 0)); return P(xc, y0 + r * Math.cos(t), z0 + r * Math.sin(t)); });
  const post = (x) => { const [a, b] = rings(x - 3, -4, x + 3, 4, 1.5, 0.8); put(solid(g), prism(P, front, a, b, 5, H + 6)); };
  const [pr, pi] = rings(-40, -14, 30, 14, 4, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 5));
  post(-34);
  // the drum, with the rope wound round it on the side facing the viewer
  mk("path", { d: poly(hull(ringX(-31, RD).concat(ringX(9, RD)))), class: "sil" }, g);
  const ph = Math.atan2(0.5, 0.612), coil = [];
  for (const x of [-23, -21, -19, -17, -15]) coil.push("M" + ringX(x, RD, 10, 0, H, ph - 1.45, ph + 1.45).map((p) => p.join(",")).join("L"));
  mk("path", { d: coil.join(""), class: "nf lo" }, g);
  // the rope and the weight
  const rope = mk("path", { class: "nf" }, g);
  const wt = mk("g", {}, g), wsol = solid(wt);
  post(12);
  // the wheel: a disc with a rim crease, spokes, a hub and a crank handle
  mk("path", { d: poly(hull(ringX(WX, R, 48).concat(ringX(WX + WT, R, 48)))), class: "sil" }, g);
  mk("path", { d: poly(ringX(WX + WT, R - 3, 48)), class: "nf lo" }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { d: poly(hull(ringX(WX + WT, 4.5, 20).concat(ringX(WX + WT + 4, 4.5, 20)))) }, g);
  mk("path", { d: poly(ringX(WX + WT + 4, 2, 12)), class: "nf lo" }, g);
  const peg = mk("path", {}, g);

  const Z = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(Z.x * 50) / 50;
    if (z === last) return;
    last = z;
    const th = 0.6 - (z - ZLO) / RD;
    const disc = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + RX, v: q.v + RY }));
    put(wsol, prism(P, front, disc(WR), disc(WR - 1.5), z, z + WH));
    rope.setAttribute("d", seg(P(RX, RY, H), P(RX, RY, z + WH)));
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = th + (k * Math.PI) / 3;
      d += seg(P(WX + WT, 4.5 * Math.cos(a), H + 4.5 * Math.sin(a)), P(WX + WT, (R - 3) * Math.cos(a), H + (R - 3) * Math.sin(a)));
    }
    spokes.setAttribute("d", d);
    const py = (R - 6) * Math.cos(th), pz = H + (R - 6) * Math.sin(th);
    peg.setAttribute("d", poly(hull(ringX(WX + WT, 2.2, 12, py, pz).concat(ringX(WX + WT + 11, 2.2, 12, py, pz)))));
  }
  const B = register(stage, (dt) => { const m = stepS(Z, dt); draw(); return m; });
  bag.add(B.unregister);
  wsol.sil.classList.add("hi");

  // the hit: the pointer's height against the rope's line at rest
  const tp = P(RX, RY, ZHI + WH), bt = P(RX, RY, ZLO);
  function set(z) {
    Z.t = z ?? REST;
    read.textContent = z == null ? "rest" : Math.round(z - ZLO) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - tp[0]) > 110 || sy < tp[1] - 50 || sy > bt[1] + 30) return set(null);
      set(clamp(ZLO + ((bt[1] - sy) / (bt[1] - tp[1])) * (ZHI + WH - ZLO) - WH / 2, ZLO, ZHI));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { Z.k = 100 * v; Z.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wheelaxle",
  means: "A wheel and axle: the big wheel turns and its drum winds the rope, lifting the weight to the pointer's height, read in cm.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[169, 125], [169, 200], [169, 160], null],
  mount,
});
