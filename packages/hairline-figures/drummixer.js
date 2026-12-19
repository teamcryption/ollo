/**
 * Drum mixer: an asphalt drum lying on two saddles over a skid, with the
 * burner's housing at its near end firing into the drum's mouth. The pointer
 * is the throttle: the nearer it comes to the burner along the skid, the
 * further the drum turns (its flights roll round) and the taller the flame.
 * At rest the drum idles and a small flame burns, bright.
 * The slider is how quickly the drum and flame follow.
 *
 * The pattern: a continuous value on springs (terrain); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -36, X1 = 36, R = 17, ZC = 26, NZ = 47, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-42, -18, 0], [66, 18, 0], [66, -18, 0], [-42, 18, 0], [X0, 0, ZC + R], [X1, 0, ZC + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ringX = (x, r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const seen = (t) => 0.61 * Math.cos(t) + 0.5 * Math.sin(t) > 0.05;

  box(-42, -18, 66, 18, 5, 1.6, 0, 4);
  box(-27, -9, -20, 9, 2.5, 1, 4, 13);
  box(20, -9, 27, 9, 2.5, 1, 4, 13);
  // the drum: the hull of its two end circles, the mouth, two tyres and the flights
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(ringX(X0, R).concat(ringX(X1, R)))));
  const tyre = (x) => { const pts = []; for (let i = 0; i <= 40; i++) { const t = -1.2 + (i / 40) * Math.PI; if (seen(t)) pts.push(P(x, (R + 0.2) * Math.cos(t), ZC + (R + 0.2) * Math.sin(t))); } return open(pts); };
  drum.cr.setAttribute("d", poly(ringX(X1, R - 1.5)) + tyre(-14) + tyre(14));
  const flights = mk("path", { class: "nf lo" }, drum.g);
  box(50, -9, 62, 9, 3.5, 1.2, 4, 36);
  put(solid(g), { sil: poly(hull(ringX(NZ, 3.2).concat(ringX(50, 3.2)))), crease: poly(ringX(NZ, 2)) });
  const flame = mk("path", { class: "sil hi" }, g);

  const sp = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const th = spring(REST * 3, sp), fl = spring(REST, sp);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3) + "," + fl.x.toFixed(3);
    if (key === last) return;
    last = key;
    let d = "";
    for (let k = 0; k < 6; k++) {
      const t = th.x + (k * Math.PI) / 3, a = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (!seen(a)) continue;
      const y = (R - 0.3) * Math.cos(a), z = ZC + (R - 0.3) * Math.sin(a);
      d += open([P(X0 + 4, y, z), P(X1 - 3, y, z)]);
    }
    flights.setAttribute("d", d);
    const h = 3 + fl.x * 9, tip = NZ - 9 - fl.x * 9;
    const pts = [[NZ, ZC], [NZ - 3, ZC + h * 0.55], [tip + 4, ZC + h], [tip, ZC], [tip + 4, ZC - h], [NZ - 3, ZC - h * 0.55]];
    flame.setAttribute("d", poly(fillet(pts, [1, 2, 3, 2, 3, 2], 4).map(([x, z]) => P(x, 0, z))));
  }
  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(fl, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function set(s) {
    th.t = s * 3; fl.t = s;
    read.textContent = s === REST ? "rest" : `${Math.round(2 + s * 10)} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -52 || x > 74 || Math.abs(y) > 34) return set(REST);
      set(clamp((x - X0) / (NZ - X0), 0.3, 1));
    },
    leave: () => set(REST),
  }));
  bag.add(() => svg.replaceChildren());
  set(REST);
  return {
    set: (v) => { th.k = fl.k = 100 * v; th.c = fl.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "drummixer",
  means: "An asphalt drum mixer: nearer the burner, the drum turns further and the flame firing into it grows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[121, 157], [227, 211], [281, 237], null],
  mount,
});
