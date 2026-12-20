/**
 * Smart lock app: a front door standing free in its frame, a lock with a round
 * plate on its leaf, and a phone beside it with one slide control. The pointer
 * slides the control: the bolt draws back into the leaf and the door swings
 * open on a spring. At rest the door stands ajar. The slider is how wide it
 * may open.
 *
 * The pattern: one continuous angle, shared by the knob, the bolt and the
 * door; the hit is the pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, hull, lerp, open, poly, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const D = Math.PI / 180, HX = -50, HY = -16, WD = 42, HD = 88, REST = 24, PH = [14, 54, 10, 4, 86];
const at = (cx, cy, a = 0) => (x, y, z) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a), z];
/** The faces of a box in the local frame T; `marks` are outlines lying on one face, by its name. The top may be inset by `i`. */
function boxF(T, x0, y0, x1, y1, z0, z1, marks = [], i = 0) {
  const q = (n, ...p) => ({ n, p: p.map((v) => T(...v)) });
  const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z0], d = [x0, y1, z0];
  const A = [x0 + i, y0 + i, z1], B = [x1 - i, y0 + i, z1], D = [x0 + i, y1 - i, z1], E = [x1 - i, y1 - i, z1];
  const fs = [q("top", A, B, E, D), q("+x", b, c, E, B), q("-x", a, d, D, A), q("+y", c, d, D, E), q("-y", a, b, B, A)];
  for (const [n, u0, v0, u1, v1] of marks) {
    const f = fs.find((g) => g.n === n), w = { "+x": x1, "-x": x0, "+y": y1, "-y": y0 }[n];
    (f.m ??= []).push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => (n[1] === "x" ? T(w, u, v) : T(u, w, v))));
  }
  return fs;
}
/** A convex body: one silhouette, the dim creases between the faces that show (never a vertical one), the marks on them. */
function body(par, P, r = 1.2) {
  const g = mk("g", {}, par), sil = mk("path", { class: "sil" }, g), cr = mk("path", { class: "nf lo" }, g), mark = mk("path", { class: "nf" }, g);
  const draw = (faces) => {
    const all = faces.flatMap((f) => f.p), mid = [0, 1, 2].map((j) => all.reduce((s, q) => s + q[j], 0) / all.length);
    const h = hull(all.map((q) => P(...q))), seen = new Map(), lines = [], marks = [];
    for (const { p, m } of faces) {
      const [u, v] = [1, 2].map((j) => p[j].map((c, t) => c - p[0][t]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = Math.sign(n.reduce((s, c, t) => s + c * (p[0][t] - mid[t]), 0));
      if (out * (n[0] * 0.612 + n[1] * 0.612 + n[2] * 0.5) <= 1e-6) continue;
      for (const o of m ?? []) marks.push(poly(o.map((q) => P(...q))));
      p.forEach((s, j) => {
        const e = p[(j + 1) % p.length], k = [s, e].map((q) => q.map((c) => c.toFixed(1)).join()).sort().join("|");
        if (seen.has(k) && Math.hypot(s[0] - e[0], s[1] - e[1]) > 2) lines.push(seg(P(...s), P(...e)));
        seen.set(k, 1);
      });
    }
    sil.setAttribute("d", poly(fillet(h, h.map(() => r))));
    cr.setAttribute("d", lines.join("")); mark.setAttribute("d", marks.join(""));
  };
  return { g, sil, draw, of: (faces) => { draw(faces); return { g, sil }; } };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.66);
  fit(C, [[-64, -34, -6], [64, -34, -6], [64, 34, -6], [-64, 34, -6], [-56, -22, 96], [0, -22, 96]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg), W = at(0, 0);
  body(g, P, 5).of(boxF(W, -64, -34, 64, 34, -6, 0));
  // the sweep of the leaf on the floor
  const arc = [];
  for (let a = 0; a <= 96; a += 6) arc.push(P(HX + WD * Math.cos(a * D), HY + WD * Math.sin(a * D), 0));
  mk("path", { class: "nf dash", d: open(arc) }, g);
  // the frame: posts, sill, lintel
  body(g, P, 1).of(boxF(W, HX - 7, HY - 7, HX, HY, 0, HD + 2));
  body(g, P, 1).of(boxF(W, HX, HY - 7, HX + WD + 1, HY, 0, 1.6));
  body(g, P, 1).of(boxF(W, HX + WD + 1, HY - 7, HX + WD + 8, HY, 0, HD + 2));
  body(g, P, 1).of(boxF(W, HX - 9, HY - 8, HX + WD + 10, HY + 1, HD + 2, HD + 9));
  const bolt = body(g, P, 0.6), leaf = body(g, P, 1), plate = mk("path", { class: "sil" }, g), bar = mk("path", { class: "nf sil" }, g);

  // the phone: an upright rounded slab in a low foot, with its screen, a ring, and the slide
  const [x0, x1, y, z0, z1] = PH, flat = (ring, v) => ring.map((q) => P(q.u, v, q.v));
  body(g, P, 3).of(boxF(W, x0 + 4, y - 11, x1 - 4, y + 6, 0, 5, [], 1));
  const rim = rrect(x0, z0, x1, z1, 6, 8);
  mk("path", { class: "sil", d: poly(hull(flat(rim, y - 5).concat(flat(rim, y)))) }, g);
  mk("path", { class: "nf lo", d: poly(flat(rrect(x0 + 1, z0 + 1, x1 - 1, z1 - 1, 5, 8), y)) }, g);
  mk("path", { class: "nf", d: poly(flat(rrect(x0 + 3, z0 + 4, x1 - 3, z1 - 4, 4, 8), y)) }, g);
  const mx = (x0 + x1) / 2, disc = (x, z, r) => flat(circ(r, 40).map((q) => ({ u: x + q.u, v: z + q.v })), y);
  mk("path", { class: "nf lo", d: seg(P(mx - 5, y, z1 - 7.5), P(mx + 5, y, z1 - 7.5)) + poly(disc(mx, 55, 14)) }, g);
  const dial = mk("path", { class: "nf" }, g);
  const tr = [x0 + 7, x1 - 7, 17, 29];
  mk("path", { class: "nf", d: poly(flat(rrect(tr[0], tr[2], tr[1], tr[3], 6, 10), y)) }, g);
  const knob = mk("path", { class: "sil hi" }, g);

  const sp = spring(REST);
  let drawn = NaN, over = null, wide = value;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.02) return;
    drawn = a;
    const T = at(HX, HY, a * D), out = lerp(8, 0, clamp(a / 60, 0, 1)), t = clamp(a / 100, 0, 1);
    const panes = (n) => [[n, 7, 10, 34, 36], [n, 7, 54, 18.5, 80], [n, 22.5, 54, 34, 80]];
    bolt.draw(boxF(T, WD - 2, -3.2, WD + out, -0.8, 44, 49));
    leaf.draw(boxF(T, 0, -4, WD, 0, 1.6, HD, [...panes("+y"), ...panes("-y"), ["+x", -3.4, 40, -0.6, 53]]));
    const s = a < 45 ? 0.2 : -4.2;
    plate.setAttribute("d", poly(circ(3.6, 28).map((q) => P(...T(WD - 4.6 + q.u, s, 46 + q.v * 1.3)))));
    bar.setAttribute("d", seg(P(...T(WD - 4.6, s, 46)), P(...T(WD - 13, s, 46))));
    knob.setAttribute("d", poly(disc(lerp(tr[0] + 6, tr[1] - 6, t), 23, 4.8)));
    // the ring on the screen fills round as the door opens
    const n = Math.round(4 + t * 44);
    dial.setAttribute("d", open(Array.from({ length: n + 1 }, (_, i) => { const b = Math.PI / 2 - (i / 48) * Math.PI * 2; return P(mx + 10 * Math.cos(b), y, 55 + 10 * Math.sin(b)); })));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    sp.t = over === null ? REST : over * 96 * wide;
    read.textContent = over === null ? "rest" : `${Math.round(sp.t)}°`;
    B.wake();
  }
  // the whole drawing is the control: left is shut, the phone's far side is wide open
  bag.add(pointer(stage, {
    move: (p) => { over = clamp((p[0] - 90) / 190, 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "smartlockapp",
  means: "A phone that opens a front door: the slide follows the pointer, the bolt draws back and the door swings open.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.95, 1],
  tour: [[100, 170], [190, 170], [280, 190], null],
  mount,
});
