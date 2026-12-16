/**
 * Parking garage: three open decks on columns, cars in their bays, two ramps
 * zigzagging up the end and a barrier at the way in. The deck under the
 * pointer opens up: the storey over it grows taller, and the barrier arm
 * rises. At rest the middle deck is bright and the arm is a touch off its
 * stand. The slider is how far a storey opens.
 *
 * The pattern: a stack that parts where it is touched. The storeys are
 * tweens; the hit is read on the resting faces, which never move.
 */
const {
  Cam, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 60, T = 4, GAP = 22, X1 = W + 24, Y1 = D + 30, FAV = 1;
const COLS = [7, 56, 105], BAYS = [[0, 1, 3], [0, 2, 3], [1, 2]], REST = [GAP, GAP + 3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, 0], [X1, Y1, -4], [X1, 0, 0], [0, Y1, 0], [0, 0, 88], [W, 0, 88]], 200, 168);
  const P = proj(C), front = facing(C), zf = Math.sqrt(1 - C.k * C.k);
  const g = mk("g", {}, svg);
  const line = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const el = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  const taper = (p, f, t, z0, z1) => {
    const a = rrect(...f), b = rrect(...t), i = rrect(t[0] + 0.8, t[1] + 0.8, t[2] - 0.8, t[3] - 0.8, 1.2);
    put(solid(p), { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, b, z1)))), crease: open(ringAt(P, run(i, front), z1)) });
  };
  // a car, nose to the front of its bay
  function car(p, k) {
    const x = 18 + k * 23, y = 18;
    taper(p, [x, y, x + 15, y + 34, 3], [x + 0.6, y + 0.6, x + 14.4, y + 33.4, 3], 1, 6.5);
    taper(p, [x + 1, y + 5, x + 14, y + 25, 2.5], [x + 2.4, y + 9, x + 12.6, y + 20, 2], 6.5, 11.5);
    line(seg(P(x + 2.5, y + 34, 4.4), P(x + 5, y + 34, 4.4)) + seg(P(x + 10, y + 34, 4.4), P(x + 12.5, y + 34, 4.4)), "nf", p);
  }

  const ground = box(g, 0, 0, X1, Y1, -4, 0, 3, 1.4);
  const decks = [0, 1, 2].map((n) => {
    const dg = mk("g", {}, g);
    const el = n ? box(dg, 0, 0, W, D, -T, 0, 2, 1.4) : ground;
    line([0, 1, 2, 3, 4].map((k) => seg(P(14 + k * 23, 14, 0), P(14 + k * 23, 52, 0))).join(""), "nf lo", dg);
    const cols = [], row = (y) => { if (n < 2) for (const x of COLS) cols.push({ x, y, el: solid(dg) }); };
    row(5);
    for (const k of BAYS[n]) car(dg, k);
    row(D - 5);
    return { dg, el, cols };
  });

  const ramps = [solid(g), solid(g)], post = solid(g);
  function ramp(el, ya, za, yb, zb) {
    const x0 = W, x1 = W + 18, q = [];
    for (const x of [x0, x1]) for (const [y, z] of [[ya, za], [yb, zb]]) q.push(P(x, y, z), P(x, y, z - 3));
    const h = hull(q), kerb = (x) => seg(P(x, ya, za), P(x, yb, zb));
    put(el, { sil: poly(fillet(h, h.map(() => 1.5), 3)), crease: kerb(x0 + 2) + kerb(x1 - 2) });
  }
  // the barrier: a cabinet, its arm over the way in, and the arm's rest
  const AX = 104, AY = D + 16;
  line(seg(P(44, D + 6, 0), P(44, Y1 - 4, 0)) + seg(P(AX + 8, D + 6, 0), P(AX + 8, Y1 - 4, 0)), "nf lo");
  box(g, 46, AY - 2, 50, AY + 2, 0, 10);
  box(g, AX - 4, AY - 4, AX + 4, AY + 4, 0, 15, 1.4, 0.9);
  const arm = line("", "sil"), bands = line("", "nf lo");
  function drawArm(t) {
    const a = t * 1.25, c = Math.cos(a), s = Math.sin(a), at = (l, w) => P(AX - l * c - w * s, AY + 4, 11.5 + l * s - w * c);
    arm.setAttribute("d", poly(fillet([at(-3, -1.5), at(56, -1.2), at(56, 1.2), at(-3, 1.5)], [2, 2, 2, 2], 3)));
    bands.setAttribute("d", [12, 22, 32, 42].map((l) => seg(at(l, -1.4), at(l + 3, 1.4))).join(""));
  }

  const gaps = REST.map((v) => tween(v)), up = tween(0.12);
  let last = "";
  const B = register(stage, (_dt, now) => {
    const h = gaps.map((t) => tval(t, now)), a = tval(up, now), key = h.concat(a).map((v) => v.toFixed(3)).join();
    if (key !== last) {
      last = key;
      const z = [0, h[0] + T, h[0] + h[1] + 2 * T];
      decks.forEach((d, n) => {
        d.dg.setAttribute("transform", `translate(0 ${(-z[n] * C.S * zf).toFixed(2)})`);
        for (const c of d.cols) { const [r, i] = rings(c.x - 2.4, c.y - 2.4, c.x + 2.4, c.y + 2.4, 1, 0.6); put(c.el, prism(P, front, r, i, 0, h[n])); }
      });
      ramp(ramps[0], D + 2, 2, 8, z[1]);
      ramp(ramps[1], 8, z[1], D - 4, z[2]);
      const [r, i] = rings(W + 18, D - 8, W + 22, D - 4, 1, 0.6);
      put(post, prism(P, front, r, i, 0, z[2] + 1));
      drawArm(a);
    }
    return !tdone(up, now) || gaps.some((t) => !tdone(t, now));
  });
  bag.add(B.unregister);

  // the resting height under the pointer, read on the front face or on the ramp end
  const corner = P(W, D, 0);
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, right = sx > corner[0], X = (sx - C.ox) / C.S;
    const x = right ? W : X / c + D, y = right ? W - X / c : D;
    if (x < -6 || y < -24) return -1;
    const z = ((x + y) * c * C.k - (sy - C.oy) / C.S) / zf;
    return z < -30 || z > 112 ? -1 : z < REST[0] ? 0 : z < REST[0] + REST[1] + T ? 1 : 2;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    act = a;
    const now = performance.now(), big = lerp(10, 20, amp);
    const to = a < 0 ? REST : a === 0 ? [GAP + big, GAP - 4] : a === 1 ? [GAP - 4, GAP + big] : [GAP + big * 0.45, GAP + big * 0.55];
    gaps.forEach((t, k) => tset(t, to[k], now, a < 0 ? 0 : Math.abs(k - a) * 45));
    tset(up, a < 0 ? 0.12 : 1, now, a < 0 ? 0 : a * 45);
    decks.forEach((d, n) => d.el.sil.classList.toggle("hi", n === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : `level ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "parkinggarage",
  means: "A three-deck parking garage: the level under the pointer opens up, the ramps follow, and the barrier arm rises.",
  rules: [1, 3, 5, 6],
  range: [0, 0.7, 1],
  tour: [[160, 211], [235, 204], [184, 88], null],
  mount,
});
