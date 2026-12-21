/**
 * Key card door lock: a hotel room door in its frame on a carpeted corridor
 * floor, a tall lock plate with a reader on the door and a lever handle
 * under it, and a key card held in front. The nearer the pointer comes to
 * the reader the closer the card moves in, and as it taps the handle drops.
 * At rest the card hangs a hand away, bright. The slider is how far the
 * handle may drop.
 *
 * The pattern: one value on a spring; the hit is read on the door's front
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 8, DX0 = -16, DX1 = 16, DZ = 66, RX = 9, RZ = 44, HZ = 31, LIFT = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-38, -4, -3], [38, -4, -3], [-38, 44, -3], [38, 44, -3], [-34, 0, 84], [34, 0, 84], [RX + 8, D + LIFT + 4, RZ + 12], [RX - 8, D + LIFT + 4, RZ + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const face = (pts, cls, r = 1) => mk("path", { d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r), 4)), class: cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const disk = (x, y, z, r, n = 16) => circ(r, n).map((q) => P(x + q.u, y, z + q.v));

  // the corridor floor with a runner, the wall with a skirting line
  box(-38, -4, -3, 38, 44, 0, 4, 1.6);
  line(poly([[-24, 14], [24, 14], [24, 42], [-24, 42]].map(([x, y]) => P(x, y, 0))) + poly([[-22, 16], [22, 16], [22, 40], [-22, 40]].map(([x, y]) => P(x, y, 0))), "lo");
  box(-34, 0, 0, 34, D - 2, 84, 1.6, 1);
  line(seg(P(-34, D - 2, 5), P(DX0 - 4, D - 2, 5)) + seg(P(DX1 + 4, D - 2, 5), P(34, D - 2, 5)), "lo");
  // a wall lamp beside the door
  box(24, D - 2, 52, 29, D + 1, 60, 1.5, 0.6);
  // the frame and the door leaf, its panels, the viewer
  face([[DX0 - 4, D - 2, 0], [DX1 + 4, D - 2, 0], [DX1 + 4, D - 2, DZ + 4], [DX0 - 4, D - 2, DZ + 4]], "sil", 1.2);
  face([[DX0, D, 0.3], [DX1, D, 0.3], [DX1, D, DZ], [DX0, D, DZ]], "", 0.6);
  line(seg(P(DX1, D - 2, DZ), P(DX1, D, DZ)) + seg(P(DX1, D - 2, 0.3), P(DX1, D, 0.3)), "lo");
  face([[DX0 + 4, D, 8], [DX1 - 10, D, 8], [DX1 - 10, D, 58], [DX0 + 4, D, 58]], "nf lo", 1);
  line(poly(disk(-3, D, 54, 1.2)), "lo");
  // the lock plate with its reader window, the lever's rose
  face([[RX - 4.5, D + 1.4, HZ - 6], [RX + 4.5, D + 1.4, HZ - 6], [RX + 4.5, D + 1.4, RZ + 8], [RX - 4.5, D + 1.4, RZ + 8]], "", 1.4);
  line(seg(P(RX + 4.5, D, HZ - 6), P(RX + 4.5, D + 1.4, HZ - 6)) + seg(P(RX + 4.5, D, RZ + 8), P(RX + 4.5, D + 1.4, RZ + 8)), "lo");
  face([[RX - 3, D + 1.4, RZ - 4], [RX + 3, D + 1.4, RZ - 4], [RX + 3, D + 1.4, RZ + 3.5], [RX - 3, D + 1.4, RZ + 3.5]], "nf lo", 0.8);
  const led = mk("ellipse", { rx: 1.6, ry: 1.6, class: "dot off" }, g);
  const lp = P(RX, D + 1.4, RZ + 6);
  led.setAttribute("cx", lp[0]); led.setAttribute("cy", lp[1]);
  mk("path", { d: poly(disk(RX, D + 1.6, HZ, 2.6)) }, g);

  const lever = solid(g), card = solid(g), stripe = mk("path", { class: "nf lo" }, card.g);
  const sp = spring(0);
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.001) return;
    drawn = sp.x;
    const t = sp.x, ang = rad(-max * clamp((t - 0.7) / 0.3, 0, 1));
    const lv = [];
    for (const [u, w] of [[0, -1.6], [0, 1.6], [-14, -1.6], [-14, 1.6]]) for (const y of [D + 2, D + 4.2]) lv.push(P(RX + u * Math.cos(ang) - w * Math.sin(ang), y, HZ + u * Math.sin(ang) + w * Math.cos(ang)));
    const lh = hull(lv);
    put(lever, { sil: poly(fillet(lh, lh.map(() => 1), 4)), crease: "" });
    // the card: a thin plate in front of the reader, tilted a little, moving in
    const y = D + 2 + LIFT * (1 - t), tilt = rad(26 * (1 - t)), z0 = RZ + 7 * (1 - t);
    const cp = [];
    for (const [u, w] of [[-7.5, -4.8], [7.5, -4.8], [7.5, 4.8], [-7.5, 4.8]]) for (const o of [0, 0.7]) cp.push(P(RX + u, y + o + w * Math.sin(tilt), z0 + w * Math.cos(tilt)));
    const ch = hull(cp);
    put(card, { sil: poly(fillet(ch, ch.map(() => 0.9), 4)), crease: "" });
    const S2 = (u, w) => P(RX + u, y + 0.7 + w * Math.sin(tilt), z0 + w * Math.cos(tilt));
    stripe.setAttribute("d", seg(S2(-6.4, 2.4), S2(6.4, 2.4)) + poly([S2(-5.6, -3.4), S2(-2.4, -3.4), S2(-2.4, -1), S2(-5.6, -1)]));
    led.setAttribute("class", t > 0.9 ? "dot m" : "dot off");
  }
  function rad(d) { return (d * Math.PI) / 180; }

  const B = register(stage, (d) => { const m = stepS(sp, d); draw(); return m; });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    sp.t = at ? clamp(1.25 - Math.hypot(at[0] - RX, (at[1] - RZ) * 0.8) / 34, 0, 1) : 0;
    card.sil.classList.add("hi");
    read.textContent = at ? Math.round(max * clamp((sp.t - 0.7) / 0.3, 0, 1)) + "°" : "rest";
    B.wake();
  }
  const onFront = ([sx, sy]) => {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c;
    return [x, (Y * C.k - (sy - C.oy) / C.S) / zf];
  };
  bag.add(pointer(stage, { move: (p) => { at = onFront(p); retarget(); }, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hotelkeycard",
  means: "A hotel door lock: the nearer the pointer comes to the reader, the closer the key card moves in, and the handle drops as it taps.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 55],
  tour: [[230, 140], [170, 170], [240, 160], null],
  mount,
});
