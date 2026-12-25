/**
 * Penguin colony: a stepped ice floe on cold water, with a slide from its top
 * ledge down into the sea. The pointer says how far down the first penguin
 * has gone; the ones queueing on the ledge drop on their bellies and follow.
 * At rest the first, bright, has just set off. The slider is the gap between
 * them.
 *
 * The pattern: a continuous place along a fixed line, on springs.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Chains of balls [x, y, z, r], each joined to the next: the outline of a soft body. */
function chains(P, S, list, cut = 0) {
  const ball = (c) => { const q = P(c[0], c[1], c[2]), r = Math.max(0.1, c[3] * S - cut); return Array.from({ length: 20 }, (_, i) => [q[0] + r * Math.cos(i * Math.PI / 10), q[1] + r * Math.sin(i * Math.PI / 10)]); };
  return list.map((ch) => ch.length < 2 ? poly(hull(ball(ch[0]))) : ch.slice(1).map((b, i) => poly(hull(ball(ch[i]).concat(ball(b))))).join("")).join("");
}
/** A soft body: its strokes first, then its fill over them, so only the outer line is left. */
function soft(parent) {
  const sil = mk("path", { class: "sil" }, parent), fo = mk("path", { class: "fo" }, parent), mark = mk("path", { class: "nf lo" }, parent);
  return { sil, dress(P, S, list, d = "") { sil.setAttribute("d", chains(P, S, list)); fo.setAttribute("d", chains(P, S, list, 0.7)); mark.setAttribute("d", d); } };
}
/** A local frame: f forward, s to the side, h up, turned by deg and scaled by k. */
const frame = (x, y, z, deg, k = 1) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return (f, q, h, r = 0) => [x + k * (f * c - q * s), y + k * (f * s + q * c), z + k * h, k * r]; };

const W = 100, D = 124, TOP = 50, X0 = 62, X1 = 82, Y0 = 30, Y1 = 100, REST = 0.2;
const down = (u) => TOP * (1 - clamp(u, 0, 1)) ** 1.7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const S = 1.72, C = Cam(45, 0.5, S);
  fit(C, [[0, D, -6], [W, 0, -6], [W, D, -6], [0, 0, 0], [12, 14, TOP + 26]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf") => mk("path", { d, class: cls }, g);
  { const [r, i] = rings(0, 0, W, D, 20, 2.4); put(solid(g), prism(P, front, r, i, -6, 0)); }
  // a ledge of ice: a chipped outline, its foot wider than its top
  const ledge = (pts, z0, z1) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length, R = pts.map(() => 5);
    const ring = (z, k) => fillet(pts.map(([x, y]) => P(cx + (x - cx) * k, cy + (y - cy) * k, z)), R);
    line(poly(hull(ring(z0, 1.03).concat(ring(z1, 1)))), "sil"); line(poly(ring(z1, 0.95)), "nf lo");
  };
  ledge([[5, 8], [84, 5], [86, 24], [82, 34], [44, 38], [6, 36]], 0, TOP);
  line(seg(P(22, 38, 46), P(25, 38, 34)) + seg(P(25, 38, 34), P(22, 38, 30)), "nf lo");
  ledge([[5, 34], [40, 36], [58, 34], [60, 56], [34, 62], [6, 58]], 0, 30);
  ledge([[6, 58], [30, 60], [58, 54], [60, 78], [44, 90], [14, 88]], 0, 12);

  const route = (u) => (u < 0 ? [72 + u * 66, 20 + clamp(-u, 0, 0.1) * 10, TOP] : [72, Y0 - 10 + (Y1 - Y0 + 10) * u, down((u - 0.14) / 0.86)]);
  // the slide: one wall of ice down its side, the run on top, a rim each edge
  const us = Array.from({ length: 33 }, (_, i) => i / 32), zs = us.map((u) => [Y0 + (Y1 - Y0) * u, down(u)]);
  line(poly([...zs.map(([y, z]) => P(X1, y, z + 2.5)), P(X1, Y1 - 6, 0), P(X1, Y0, 0)]), "sil");
  line(poly([...zs.map(([y, z]) => P(X0, y, z + 2.5)), ...zs.slice().reverse().map(([y, z]) => P(X1, y, z + 2.5))]), "sil");
  line(open(zs.map(([y, z]) => P(X0 + 4, y, z))) + open(zs.map(([y, z]) => P(X1 - 4, y, z))), "nf lo");
  line(open([P(X1, Y0 + 10, 20), P(X1, Y0 + 22, 13), P(X1, Y0 + 30, 13)]), "nf lo");
  const rip = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));

  /** A penguin with its feet at p, turned to yaw, tipped forward by tilt degrees. */
  function penguin(b, p, yaw, tilt, k) {
    const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)), ex = Math.cos(rad(yaw)), ey = Math.sin(rad(yaw)), l = Math.sin(rad(clamp(tilt, 0, 90)));
    const at = (h, f, q, r = 0) => { const a = h - 7 * l, e = a * s + f * c, z = a * c - f * s + 4.6 * l; return [p[0] + k * (e * ex - q * ey), p[1] + k * (e * ey + q * ex), p[2] + k * z, k * r]; };
    const oval = Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10; return P(...at(6.4 + 4.6 * Math.sin(a), 4, 2.9 * Math.cos(a) * (1 - 0.2 * Math.sin(a)))); });
    const eye = (q) => { const e = P(...at(15.4 + l, 2.7 - 3.4 * l, q)); return seg(e, [e[0], e[1] + 1]); };
    b.dress(P, S, [
      [at(5, 0, 0, 4.7), at(10, 0, 0, 3.9), at(14.6 + 2 * l, 0.3 - 1.6 * l, 0, 3.1)], [at(14.4 + 4 * l, 2.4 - 3.6 * l, 0, 1.3), at(14 + 9 * l, 6.2 - 6.6 * l, 0, 0.35)],
      [at(10.5, 0, 3.6, 1.2), at(4.6 - 2 * l, -0.5, 6.4 - 1.4 * l, 0.8)], [at(10.5, 0, -3.6, 1.2), at(4.6 + 2 * l, -0.5 + 1.5 * l, -6.4 - 2 * l, 0.8)],
      [at(0.9, 1, 2, 1.2), at(0.9 - 3 * l, 3.6 - 3.4 * l, 2.4, 1)], [at(0.9, 1, -2, 1.2), at(0.9 - 3 * l, 3.6 - 3.4 * l, -2.4, 1)],
    ], (l < 0.4 ? poly(oval) : open([[14.5, 1.2], [11, 1.6], [7, 1.8], [3, 1]].map(([h, f]) => P(...at(h, f, -3.9))))) + eye(1.7) + eye(-1.7));
  }
  penguin(soft(g), [22, 47, 30], 30, 0, 1.25); penguin(soft(g), [44, 50, 30], 62, 0, 1.05);
  penguin(soft(g), [24, 74, 12], 50, 0, 1.3); penguin(soft(g), [38, 78, 12], 40, 0, 0.8);

  const birds = [3, 2, 1, 0].map((i) => ({ i, b: soft(g), u: spring(REST - i * value), last: NaN })).reverse();
  birds[0].b.sil.classList.add("hi");
  const all = Array.from({ length: 41 }, (_, i) => P(...route(i / 40)));

  function draw(o) {
    const u = o.u.x;
    if (u === o.last) return;
    o.last = u;
    const p = route(u), n = route(u + 0.02), tip = clamp((u - 0.02) / 0.13, 0, 1), slope = Math.atan2(p[2] - n[2], Math.max(0.1, n[1] - p[1])) * 180 / Math.PI;
    if (u > 1) p[2] = -Math.min(1.6, (u - 1) * 16);
    penguin(o.b, p, lerp(45, 90, clamp((u + 0.1) / 0.12, 0, 1)), tip * (90 + (u > 0 && u < 1 ? slope : 0)), 1.25);
    if (o.i === 0) {
      const w = clamp((u - 0.8) / 0.3, 0, 1);
      rip.forEach((r, k) => r.setAttribute("d", poly(disc(72, 106, 7 + k * 3.4 + w * (2 + k * 1.2), 40).map((q) => P(q.u, q.v, 0)))));
    }
  }
  const B = register(stage, (dt) => { let m = false; for (const o of birds) { if (stepS(o.u, dt)) m = true; draw(o); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    birds.forEach((o) => { o.u.t = (over ?? REST) - o.i * gap; });
    read.textContent = over === null ? "rest" : Math.round(over * 30) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { let k = 0, bd = Infinity; all.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; k = i; } }); over = (k / 40) * 1.08; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { gap = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "penguincolony",
  means: "Penguins on a stepped ice floe: the pointer sends the first one down the slide to the water, and the queue follows on their bellies.",
  rules: [1, 3, 5, 8],
  range: [0.22, 0.26, 0.29],
  tour: [[225, 190], [181, 245], [278, 122], null],
  mount,
});
