/**
 * Ground power unit: a wheeled generator cart with a tow bar, a vented
 * side, and a cable reel on its back, the cable running down to a plug on
 * the apron. The plug follows the pointer across the ground, the reel turns
 * as the cable pays out, and the read-out is the cable out. At rest the plug
 * lies a short way from the cart, bright. The slider is the cable's reach.
 *
 * The pattern: one part following the pointer on the ground (spring).
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 58, W = 34, Z0 = 9, ZT = 34, RX = 42, RZ = ZT + 13, RD = 7, RF = 11, EX = RX + RD, EY = W / 2;
const BOX = [18, -4, L + 40, W + 34], REST = [L + 22, W - 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-24, -2, 0], [BOX[2], BOX[1], 0], [BOX[0], BOX[3], 0], [BOX[2], BOX[3], 0], [RX, 4, RZ + RF], [-24, W / 2, 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, y, cz, r, n = 28) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, cz + r * Math.sin(t))); }
    return pts;
  };
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // far wheels, tow bar, body with its vents and lamp, cradle
  for (const cx of [10, 48]) mk("path", { d: poly(disc(cx, 1, 7, 7, 24)), class: "lo" }, g);
  mk("path", { d: seg(P(0, W / 2 - 4, 10), P(-20, W / 2, 6)) + seg(P(0, W / 2 + 4, 10), P(-20, W / 2, 6)) + poly(disc(-22, W / 2, 6, 2.2, 12)), class: "nf" }, g);
  block(0, 0, L, W, 5, 1.6, Z0, ZT);
  let vents = "";
  for (let k = 0; k < 5; k++) vents += seg(P(8 + k * 4, W, 15), P(8 + k * 4, W, 28));
  mk("path", { d: vents, class: "nf lo" }, g);
  mk("path", { d: poly([P(34, W, 20), P(50, W, 20), P(50, W, 29), P(34, W, 29)]), class: "nf lo" }, g);
  block(32, 5, 52, W - 5, 2, 0.8, ZT, ZT + 4);

  // the reel: far flange, drum, near flange with a spoke that turns
  mk("path", { d: poly(disc(RX, 6, RZ, RF)), class: "lo" }, g);
  const drum = disc(RX, 7, RZ, RD).concat(disc(RX, W - 7, RZ, RD));
  mk("path", { d: poly(hull(drum)), class: "sil" }, g);
  mk("path", { d: poly(disc(RX, W - 6, RZ, RF)), class: "sil" }, g);
  mk("path", { d: poly(disc(RX, W - 6, RZ, 2.4, 12)), class: "nf lo" }, g);
  const spoke = mk("path", { class: "nf lo" }, g);

  for (const cx of [10, 48]) {
    mk("path", { d: poly(disc(cx, W, 7, 7, 24)), class: "sil" }, g);
    mk("path", { d: poly(disc(cx, W, 7, 2.5, 12)), class: "nf lo" }, g);
  }
  const cable = mk("path", { class: "nf" }, g);
  const plug = solid(g);
  plug.sil.classList.add("hi");

  const px = spring(REST[0]), py = spring(REST[1]);
  let lx = NaN, ly = NaN;
  function draw(x, y) {
    if (x === lx && y === ly) return;
    lx = x; ly = y;
    const pts = [];
    let len = 0, prev = null;
    // stays above the body until it clears the near edge, then drapes to the ground
    const uc = Math.min(x > L ? (L - EX) / (x - EX) : 1, y > W ? (W - EY) / (y - EY) : 1);
    for (let s = 0; s <= 24; s++) {
      const u = s / 24, f = clamp((u - uc) / ((1 - uc) * 0.8), 0, 1);
      const w = [lerp(EX, x, u), lerp(EY, y, u), u < uc ? lerp(RZ - 2, ZT + 1.5, u / uc) : (ZT + 0.5) * (1 - f) ** 2 + 1];
      if (prev) len += Math.hypot(w[0] - prev[0], w[1] - prev[1], w[2] - prev[2]);
      prev = w;
      pts.push(P(...w));
    }
    cable.setAttribute("d", open(pts));
    const [o, i] = rings(x - 3.5, y - 3.5, x + 3.5, y + 3.5, 1.4, 0.7);
    put(plug, prism(P, front, o, i, 0, 4.5));
    const a = len / RD, c = Math.cos(a) * (RF - 2), sn = Math.sin(a) * (RF - 2);
    spoke.setAttribute("d", seg(P(RX - c, W - 6, RZ - sn), P(RX + c, W - 6, RZ + sn)) + seg(P(RX + sn, W - 6, RZ - c), P(RX - sn, W - 6, RZ + c)));
    return len;
  }
  const B = register(stage, (dt) => { const m = stepS(px, dt) | stepS(py, dt); draw(px.x, py.x); return !!m; });
  bag.add(B.unregister);
  draw(REST[0], REST[1]);

  // the hit: the pointer on the ground plane; the plug's target clamped to the reach and kept off the cart
  let on = false, cur = REST;
  function target(x, y) {
    x = clamp(x, BOX[0], BOX[2]); y = clamp(y, BOX[1], BOX[3]);
    const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy), m = Math.min(1, reach / d);
    x = EX + dx * m; y = EY + dy * m;
    if (x < L + 8 && y < W + 8) { if (L + 8 - x < W + 8 - y) x = L + 8; else y = W + 8; }
    return [x, y];
  }
  function aim(p) {
    on = p !== null; cur = p;
    const [x, y] = on ? target(...p) : REST;
    px.t = x; py.t = y;
    const out = Math.hypot(x - EX, y - EY) + RZ;
    read.textContent = on ? (out / 8).toFixed(1) + " m" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -40 || x > BOX[2] + 30 || y < -40 || y > BOX[3] + 30) return aim(null);
    aim([x, y]);
  }
  aim(null);
  bag.add(pointer(stage, { move, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (on) aim(cur); }, destroy: bag.dispose };
}

hairline({
  name: "groundpower",
  means: "A ground power unit on wheels: its cable pays off the reel to a plug that follows the pointer across the apron.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 75],
  tour: [[330, 230], [215, 272], [82, 224], null],
  mount,
});
