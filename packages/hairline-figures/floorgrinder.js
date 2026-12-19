/**
 * Floor grinder: a three-head floor grinder on a concrete floor, a boxy
 * head housing with three disc hubs on its deck, a motor at its back, a
 * dust port and a two-bar push handle. The pointer on the floor is where it
 * should be pushed: it slides there on a spring and the polished track it
 * grinds runs from its start to where it is. At rest the track is bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous slide (terrain's spring, on x and y); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, hull, run, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 70, LY = 52, H = 19, START = [-38, 22], REST = [22, -14], MX = LX - H - 4, MY = LY - H - 4, K = 0.0025;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-LX, -LY, -5], [LX, LY, -5], [LX, -LY, -5], [-LX, LY, -5], [-MX - 46, -MY - 10, 54], [-MX - 46, MY + 10, 54]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-LX, -LY, LX, LY, 7, 2);
  put(solid(g), prism(P, front, fr, fi, -5, 0));
  const track = mk("path", { class: "nf hi" }, g);
  const handle = mk("path", { class: "nf" }, g), grip = solid(g);
  const port = solid(g), house = solid(g), skirt = mk("path", { class: "nf lo" }, g), motor = solid(g);
  const hubs = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "", over = null;
  const foot = (x, y) => rings(x - H, y - H, x + H, y + H, 6, 2);

  function draw() {
    const x = tx.x, y = ty.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    track.setAttribute("d", poly(hull(ringAt(P, foot(START[0], START[1])[0], 0.2).concat(ringAt(P, foot(x, y)[0], 0.2)))));
    const hx = x - 46;
    handle.setAttribute("d", seg(P(x - 14, y - 8, 16), P(hx, y - 8, 52)) + seg(P(x - 14, y + 8, 16), P(hx, y + 8, 52)));
    const [gr, gi] = rings(hx - 1.6, y - 12, hx + 1.6, y + 12, 1.6, 0.5);
    put(grip, prism(P, front, gr, gi, 51, 54));
    put(port, prism(P, front, disc(x - 12, y - H - 3, 3.6, 16), disc(x - 12, y - H - 3, 2.6, 16), 6, 15));
    const [hr, hi] = foot(x, y);
    put(house, prism(P, front, hr, hi, 2, 15));
    skirt.setAttribute("d", open(ringAt(P, run(hr, front), 5)));
    put(motor, prism(P, front, disc(x - 9, y, 8.5, 28), disc(x - 9, y, 7, 28), 15, 27));
    [[6, -10], [6, 10], [12, 0]].forEach(([dx, dy], i) => hubs[i].setAttribute("d", poly(ringAt(P, disc(x + dx, y + dy, 4.2, 18), 15))));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    const a = 2 * H * (Math.abs(x - START[0]) + Math.abs(y - START[1])) + 4 * H * H;
    read.textContent = over ? (a * K).toFixed(1) + " m²" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > LX + 10 || Math.abs(y) > LY + 10 ? null : [clamp(x, -MX, MX), clamp(y, -MY, MY)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "floorgrinder",
  means: "A three-head floor grinder on concrete: pushed to the pointer, it slides there and leaves a bright polished track.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[286, 209], [229, 249], [114, 192], null],
  mount,
});
