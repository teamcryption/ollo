/**
 * Coffee roastery: two walls of a roasting room. A drum roaster with a hopper
 * and a flue stands at the back, its wide round cooling tray before it, silos
 * of green beans on the wall and sacks heaped under them. The tray's stirring
 * arm swings round to the pointer and carries the beans with it. At rest the
 * arm, bright, waits across the tray with the beans swept into a drift behind
 * it. The slider is how far the arm may sweep.
 *
 * The pattern: a continuous angle on a spring; the hit is on the tray's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, place, poly, prism, proj, rad, rings, ringAt, rrect, run, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 122, D = 116, H = 84, T = 4, TX = 50, TY = 77, TR = 35, TZ = 20, HOME = -0.45;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const arc = (x, y, r, z) => open(ringAt(P, run(disc(x, y, r), front), z));
  const stack = (p, x, y, rs, cls = "sil") => line(p, poly(hull(rs.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z)))), cls);
  const wheel = (x, y, z, r) => circ(r, 36).map((q) => P(x + q.u, y, z + q.v));

  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - 1, -1, H), P(-1, -1, H), P(-1, D - 1, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // one broad window of small panes
  const fx = (y0, z0, y1, z1) => poly(rrect(y0, z0, y1, z1, 0.8, 3).map((q) => P(0, q.u, q.v)));
  line(g, fx(50, 34, 102, 68), "");
  line(g, [63, 76, 89].map((y) => seg(P(0, y, 34), P(0, y, 68))).join("") + seg(P(0, 50, 51), P(0, 102, 51)));

  // three silos of green beans along the wall, the sacks under them
  box(g, 64, 0, 120, 3, 68, 71, 0.8, 0.5);
  for (const x of [74, 92, 110]) {
    stack(g, x, 10, [[2, 35], [8, 45], [8, 70], [6, 72]]);
    line(g, arc(x, 10, 8, 46) + arc(x, 10, 8, 69) + arc(x, 10, 8, 59));
  }
  const sack = (x, y, z, s = 1) => {
    stack(g, x, y, [[7.5 * s, z], [9 * s, z + 4], [8.6 * s, z + 11], [4 * s, z + 16]]);
    stack(g, x, y, [[2.6 * s, z + 15.5], [4.6 * s, z + 19]], "");
    line(g, arc(x, y, 8.8 * s, z + 7));
  };
  box(g, 80, 14, 121, 52, 0, 3, 1.4);
  sack(90, 24, 3); sack(111, 24, 3); sack(90, 42, 3); sack(111, 42, 3); sack(106, 72, 0, 1.15);

  // the roaster: plinth, flue, drum on its side, hopper, round front with its door
  const RX = 40, RZ = 38, RR = 18, RY = 41;
  box(g, 20, 6, 60, 40, 0, 18, 2, 1);
  stack(g, 26, 10, [[3.4, 40], [3.4, 82]]);
  line(g, arc(26, 10, 3.4, 81));
  line(g, poly(hull([...wheel(RX, 10, RZ, RR), ...wheel(RX, RY, RZ, RR)])), "sil");
  line(g, poly(wheel(RX, RY, RZ, RR - 1.6)) + open(wheel(RX, 22, RZ, RR).slice(1, 14)));
  line(g, poly(wheel(RX, RY, RZ, 9.6)), "");
  line(g, poly(wheel(RX, RY, RZ, 6.4)));
  stack(g, RX, 26, [[4.4, 55], [4.4, 59], [13, 74], [13, 76]]);
  line(g, poly(ringAt(P, disc(RX, 26, 11.6), 76)));
  // the chute from the door down to the tray
  line(g, poly(hull([P(34, RY, 28), P(46, RY, 28), P(34, 52, TZ + 3), P(46, 52, TZ + 3), P(46, RY, 25), P(46, 52, TZ)])), "");

  // the cooling tray
  stack(g, TX, TY, [[18, 0], [18, 12]]);
  stack(g, TX, TY, [[TR - 2, 11], [TR, 14], [TR, TZ]]);
  line(g, arc(TX, TY, TR, 14.5));
  line(g, poly(ringAt(P, disc(TX, TY, TR - 2), TZ)), "");
  // the beans, each at its own radius and lag behind the arm, then the arm and its ploughs
  const beans = Array.from({ length: 84 }, (_, i) => {
    const f = (i * 0.618034) % 1, r = 8 + 22 * Math.sqrt((i + 0.5) / 84);
    return { r, lag: 0.22 + 1.75 * f * f, el: mk("circle", { r: 1.8, class: "dot m" }, g) };
  });
  const arm = solid(g), vanes = mk("g", {}, g), vane = [0, 1, 2, 3].map(() => line(vanes, "", ""));
  const hub = mk("g", {}, g);
  stack(hub, TX, TY, [[3.6, TZ], [3.6, TZ + 9], [2, TZ + 11]]);
  line(hub, arc(TX, TY, 3.6, TZ + 8));
  arm.sil.classList.add("hi");

  const turn = (u, v, a) => [TX + u * Math.cos(a) - v * Math.sin(a), TY + u * Math.sin(a) + v * Math.cos(a)];
  const ang = spring(HOME);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const at = (pts, z) => pts.map(([u, v]) => P(...turn(u, v, a), z)), bar = rrect(-TR + 4, -1.6, TR - 4, 1.6, 1.5, 4).map((q) => [q.u, q.v]);
    put(arm, { sil: poly(hull(at(bar, TZ + 5).concat(at(bar, TZ + 8)))), crease: poly(at(rrect(-TR + 5, -0.7, TR - 5, 0.7, 0.6, 3).map((q) => [q.u, q.v]), TZ + 8)) });
    [-26, -15, 15, 26].forEach((u, i) => vane[i].setAttribute("d", poly(fillet([...at([[u - 4.4, -3.6], [u + 4.4, 3.6]], TZ + 5.4), ...at([[u + 4.4, 3.6], [u - 4.4, -3.6]], TZ + 0.4)], [0.8, 0.8, 0.8, 0.8], 3))));
    beans.forEach((b, i) => place(b.el, P(...turn(i % 2 ? b.r : -b.r, 0, a - b.lag), TZ)));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function leave() { ang.t = HOME; read.textContent = "rest"; B.wake(); }
  function move([x, y]) {
    const [wx, wy] = unproj(C, x, y, TZ), far = Math.hypot(wx - TX, wy - TY);
    if (far < 3) return;
    // either half of the arm may come to the pointer: the shorter way round
    let d = Math.atan2(wy - TY, wx - TX) - HOME;
    d -= Math.PI * Math.round(d / Math.PI - 0.5); // 0 … a half turn on from home
    const s = clamp(d, 0, Math.PI) * most;
    ang.t = HOME + s;
    read.textContent = Math.round((s * 180) / Math.PI) + "°";
    B.wake();
  }
  draw(HOME); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "coffeeroastery",
  means: "A roasting room cut open: the arm in the cooling tray swings round to the pointer and carries the hot beans with it.",
  rules: [3, 4, 5, 8],
  range: [0.4, 1, 1],
  tour: [[165, 225], [215, 200], [130, 215], null],
  mount,
});
