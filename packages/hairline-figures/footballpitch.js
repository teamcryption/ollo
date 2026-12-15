/**
 * Football pitch: a marked pitch on a slab, a netted goal at each end and a
 * floodlight mast at each corner. The ball rolls after the pointer, its path
 * dashed behind it, and the masts climb as it comes near them. At rest the
 * ball waits off centre and the masts stand at uneven heights; the far goal's
 * end is the taller. The slider is how high the masts climb.
 *
 * The pattern: a point on the ground plane (terrain), with a falloff to four
 * standing parts.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, r2, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 132, Y = 88, M = 13, GW = 15, GH = 17, GD = 9, BR = 5, BASE = 20, TOP = 68;
const HOME = [44, 64];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 1.62, C = Cam(45, 0.5, S);
  fit(C, [[-M, -M, TOP + 8], [-M, -M, -5], [X + M, -M, -5], [X + M, Y + M, -5], [-M, Y + M, -5]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-M, -M, X + M, Y + M, 8, 1.6);
  put(solid(g), prism(P, front, sr, si, -5, 0));

  // the markings
  const rect = (x0, y0, x1, y1) => poly([P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)]);
  const arc = (cx, cy, r, a0, a1) => { const q = []; for (let i = 0; i <= 24; i++) { const a = a0 + ((a1 - a0) * i) / 24; q.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); } return open(q); };
  const m = Y / 2, H = Math.PI / 2;
  mk("path", { class: "nf", d: rect(0, 0, X, Y) }, g);
  mk("path", { class: "nf lo", d: seg(P(X / 2, 0, 0), P(X / 2, Y, 0)) + arc(X / 2, m, 14, 0, 4 * H) + rect(0, m - 26, 23, m + 26) + rect(0, m - 14, 9, m + 14) + rect(X - 23, m - 26, X, m + 26) + rect(X - 9, m - 14, X, m + 14)
    + arc(16, m, 13, -1, 1) + arc(X - 16, m, 13, Math.PI - 1, Math.PI + 1) + arc(0, 0, 5, 0, H) + arc(X, 0, 5, H, 2 * H) + arc(X, Y, 5, 2 * H, 3 * H) + arc(0, Y, 5, 3 * H, 4 * H) }, g);

  // a mast: a tapering pole on a foot with a lamp panel of six lights, facing the pitch along y
  const masts = [[-6, -6], [X + 6, -6], [-6, Y + 6], [X + 6, Y + 6]].map(([x, y]) => ({ x, y, grp: null, h: spring(BASE), last: NaN }));
  function build(t) {
    t.grp = mk("g", {}, g);
    const [a, b] = rings(t.x - 4, t.y - 4, t.x + 4, t.y + 4, 1.5, 0.8);
    put(solid(t.grp), prism(P, front, a, b, 0, 3));
    t.pole = mk("path", { class: "sil" }, t.grp);
    t.head = mk("path", { class: "sil" }, t.grp);
    t.lamps = mk("path", { class: "nf lo" }, t.grp);
  }
  const ring = (t, r) => circ(r, 14).map((q) => ({ ...q, u: q.u + t.x, v: q.v + t.y }));
  function drawMast(t) {
    if (t.h.x === t.last) return;
    t.last = t.h.x;
    const z = t.h.x;
    t.pole.setAttribute("d", poly(hull(ringAt(P, ring(t, 1.7), 3).concat(ringAt(P, ring(t, 1.1), z)))));
    const face = (yy) => [P(t.x - 10, yy, z - 1), P(t.x + 10, yy, z - 1), P(t.x + 10, yy - 2, z + 13), P(t.x - 10, yy - 2, z + 13)];
    t.head.setAttribute("d", poly(hull(face(t.y + 2.6).concat(face(t.y)))));
    let d = "";
    for (const i of [-1, 0, 1]) for (const j of [0, 1]) { const q = []; for (let k = 0; k < 12; k++) { const w = (k / 12) * Math.PI * 2, zz = 2.7 + j * 6.2 + 2.1 * Math.sin(w); q.push(P(t.x + i * 6.2 + 2.1 * Math.cos(w), t.y + 2.6 - (2 * (zz + 1)) / 14, z + zz)); } d += poly(q); }
    t.lamps.setAttribute("d", d);
  }

  // a goal: the frame on the line, the net falling back from it
  function goal(x, dir) {
    const grp = mk("g", {}, g), b = x + dir * GD, t = x + dir * 3, y0 = m - GW, y1 = m + GW;
    let net = "";
    for (let i = 1; i < 6; i++) { const y = y0 + (i / 6) * 2 * GW; net += open([P(x, y, GH), P(t, y, GH), P(b, y, 0)]); }
    for (const f of [0.33, 0.67]) { const xx = b + (t - b) * f; net += open([P(x, y0, GH * f), P(xx, y0, GH * f), P(xx, y1, GH * f), P(x, y1, GH * f)]); }
    mk("path", { class: "nf lo", d: net }, grp);
    mk("path", { class: "nf", d: open([P(x, y0, GH), P(t, y0, GH), P(b, y0, 0), P(b, y1, 0), P(t, y1, GH), P(x, y1, GH)]) + seg(P(t, y0, GH), P(t, y1, GH)) + seg(P(x, y0, 0), P(b, y0, 0)) + seg(P(x, y1, 0), P(b, y1, 0)) }, grp);
    const frame = mk("path", { class: "nf sil", d: open([P(x, y0, 0), P(x, y0, GH), P(x, y1, GH), P(x, y1, 0)]) }, grp);
    return frame;
  }

  build(masts[0]);
  const goals = [goal(0, -1)];
  build(masts[1]); build(masts[2]);
  const trail = mk("path", { class: "nf dash" }, g);
  const ball = mk("g", {}, g), skin = mk("path", { class: "sil hi" }, ball), patch = mk("path", { class: "nf lo" }, ball);
  goals.push(goal(X, 1));
  build(masts[3]);

  const bx = spring(HOME[0]), by = spring(HOME[1]);
  let key = "";
  function drawBall() {
    const k = r2(bx.x) + "," + r2(by.x);
    if (k === key) return;
    key = k;
    const [cx, cy] = P(bx.x, by.x, BR), r = BR * S;
    skin.setAttribute("d", poly(Array.from({ length: 28 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 14), cy + r * Math.sin((i * Math.PI) / 14)])));
    const turn = (bx.x - by.x) / 6, v = [];
    for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * Math.PI * 2; v.push([Math.cos(a), Math.sin(a)]); }
    patch.setAttribute("d", poly(v.map(([a, b]) => [cx + a * r * 0.42, cy + b * r * 0.42])) + v.map(([a, b]) => seg([cx + a * r * 0.42, cy + b * r * 0.42], [cx + a * r * 0.9, cy + b * r * 0.9])).join(""));
    const far = Math.hypot(bx.x - X / 2, by.x - m);
    trail.setAttribute("d", far > 5 ? seg(P(X / 2, m, 0), P(bx.x, by.x, 0)) : "");
  }

  const B = register(stage, (dt) => {
    let moving = stepS(bx, dt);
    if (stepS(by, dt)) moving = true;
    drawBall();
    for (const t of masts) { if (stepS(t.h, dt)) moving = true; drawMast(t); }
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    let on = null;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); if (x > -M - 6 && x < X + M + 6 && y > -M - 6 && y < Y + M + 6) on = [clamp(x, -4, X + 4), clamp(y, 6, Y - 6)]; }
    if (on && (on[0] < BR || on[0] > X - BR)) on[1] = clamp(on[1], m - GW + 6, m + GW - 6);
    const [tx, ty] = on || HOME;
    bx.t = tx; by.t = ty;
    masts.forEach((t, k) => {
      const d = Math.hypot(t.x - tx, t.y - ty);
      t.h.t = on ? BASE + 8 + (TOP - BASE - 8) * reach * clamp(1.3 - d / 130, 0.4, 1) : BASE + [12, 5, 8, 0][k];
    });
    read.textContent = on ? Math.round((Math.min(Math.abs(tx), Math.abs(X - tx)) * 105) / X) + " m" : "rest";
    B.wake();
  }
  let held = null;
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim((held = p)), leave: () => aim((held = null)) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(held); }, destroy: bag.dispose };
}

hairline({
  name: "footballpitch",
  means: "A football pitch: the ball rolls to the pointer, into either goal, and the floodlights nearest it rise.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[127, 176], [200, 205], [271, 248], null],
  mount,
});
