/**
 * Antikythera mechanism: a low wooden case with a large toothed gear set in
 * its lid, a small gear meshing with it, a subsidiary dial, and a crank on a
 * hub at the near corner. The pointer turns the crank: its arm follows the
 * pointer round the hub on a spring, and the gears and the dial's hand turn
 * with it at their own ratios. At rest the crank stands a little turned and
 * the main hand is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (spotlights), unwrapped round the hub; the
 * input is the pointer on the lid's plane, which never moves.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 16, G1 = [-14, -4, 26, 32], G2 = [24, -20, 10, 12], D = [-28, 30, 8], HUB = [40, 30], ARM = 12, REST = 0.7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-48, -38, 0], [56, 42, 0], [56, -38, 0], [-48, 42, 0], [-48, -38, T], [HUB[0] + ARM, HUB[1] + ARM, T + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-48, -38, 56, 42, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, T));
  const at = (cx, cy, r, a) => P(cx + r * Math.cos(a), cy + r * Math.sin(a), T);
  const ringD = (cx, cy, r) => poly(circ(r, 48).map((q) => P(cx + q.u, cy + q.v, T)));
  mk("path", { class: "nf lo", d: ringD(G1[0], G1[1], G1[2] - 9) + ringD(D[0], D[1], D[2]) + ringD(D[0], D[1], D[2] - 2.5) }, g);
  const gear1 = mk("path", { class: "nf" }, g), gear2 = mk("path", { class: "nf" }, g);
  const spokes = mk("path", { class: "nf lo" }, g), hand = mk("path", { class: "nf hi" }, g), hand2 = mk("path", { class: "nf sil" }, g);
  const hub = solid(g);
  const off = (rg) => rg.map((q) => ({ ...q, u: q.u + HUB[0], v: q.v + HUB[1] }));
  put(hub, prism(P, front, off(circ(4, 24)), off(circ(3, 24)), T, T + 3));
  const arm = mk("path", { class: "nf sil" }, g), knob = solid(g);

  function teeth([cx, cy, r, n], a) {
    const pts = [];
    for (let i = 0; i < n * 4; i++) { const f = a + (i / (n * 4)) * Math.PI * 2, rr = i % 4 < 2 ? r : r - 2.4; pts.push(at(cx, cy, rr, f)); }
    return poly(pts);
  }
  const th = spring(REST);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = th.x, a1 = a / 3, a2 = -a1 * (G1[3] / G2[3]), a3 = a / 12;
    gear1.setAttribute("d", teeth(G1, a1));
    gear2.setAttribute("d", teeth(G2, a2));
    let sp = "";
    for (let k = 0; k < 4; k++) sp += seg(at(G1[0], G1[1], 3, a1 + k * Math.PI / 2), at(G1[0], G1[1], G1[2] - 9, a1 + k * Math.PI / 2));
    spokes.setAttribute("d", sp + seg(at(G2[0], G2[1], 0, 0), at(G2[0], G2[1], G2[2] - 3, a2)));
    hand.setAttribute("d", seg(at(G1[0], G1[1], -4, a1), at(G1[0], G1[1], G1[2] - 4, a1)));
    hand2.setAttribute("d", seg(at(D[0], D[1], 0, 0), at(D[0], D[1], D[2] - 1, a3)));
    const kx = HUB[0] + ARM * Math.cos(a), ky = HUB[1] + ARM * Math.sin(a);
    arm.setAttribute("d", seg(P(HUB[0], HUB[1], T + 3), P(kx, ky, T + 3)));
    put(knob, prism(P, front, circ(2.2, 20).map((q) => ({ ...q, u: q.u + kx, v: q.v + ky })), circ(1.4, 20).map((q) => ({ ...q, u: q.u + kx, v: q.v + ky })), T + 3, T + 11));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  const deg = (a) => String(((Math.round((a / 3) * 180 / Math.PI) % 360) + 360) % 360).padStart(3, "0") + "°";
  function aim(t, on) { th.t = t; read.textContent = on ? deg(t) : "rest"; B.wake(); }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], T), dx = x - HUB[0], dy = y - HUB[1];
      if (Math.hypot(dx, dy) > 90) return aim(REST, false);
      let f = Math.atan2(dy, dx);
      while (f - th.t > Math.PI) f -= 2 * Math.PI;
      while (f - th.t < -Math.PI) f += 2 * Math.PI;
      aim(f, true);
    },
    leave: () => aim(REST + Math.round((th.t - REST) / (2 * Math.PI)) * 2 * Math.PI, false),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "antikythera",
  means: "The Antikythera mechanism: the crank follows the pointer round its hub, and the gears and dial hands turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 210], [220, 250], [165, 193], null],
  mount,
});
