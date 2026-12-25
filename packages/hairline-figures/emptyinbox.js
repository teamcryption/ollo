/**
 * Empty inbox: an open letter tray with nothing left in it but a plant that
 * has taken root, and one last envelope lying over the front lip. Moving the
 * pointer towards the lip sends the envelope off the tray and up, and the
 * plant grows into the room it leaves. At rest the envelope is bright, the
 * plant a sprout. The slider is how high the plant grows.
 *
 * The pattern: one continuous travel read on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 60, H = 20, LIP = 6, T = 3.5, S = 2.25, PX = 54, PY = 20;
// leaves: height along the stem, side, length, when it opens
const LEAVES = [[0.3, -1, 15, -0.5], [0.42, 1, 16, -0.4], [0.58, -1, 15, 0.1], [0.7, 1, 14, 0.2], [0.84, -1, 12, 0.35], [0.92, 1, 11, 0.45], [1, 0, 12, -0.6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let grow = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-6, -6, -4], [W + 6, -6, -4], [-6, D + 12, -4], [W + 6, D + 12, -4], [PX, PY, 76], [10, 62, 78]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, z0, z1, b = 1) => {
    const [a, c] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  // a side of the tray: scooped from the back wall down to the lip
  const side = (x0, x1) => {
    const prof = fillet([[0, 0], [D, 0], [D, LIP], [D * 0.5, H], [0, H]], [0.5, 2, 3, 8, 2], 5);
    mk("path", { class: "sil", d: poly(hull(prof.flatMap(([y, z]) => [P(x0, y, z), P(x1, y, z)]))) }, g);
    mk("path", { class: "nf lo", d: open(prof.filter((q) => q[1] >= LIP - 1).map(([y, z]) => P(x1 - 0.8, y, z - 0.6))) }, g);
  };

  box(-6, -6, W + 6, D + 12, 9, -4, 0, 1.6);
  box(0, 0, W, D, 3, 0, 2);
  box(0, 0, W, T, 1.5, 0, H);
  side(0, T);
  // the soil it grows from
  const soil = [];
  for (const [r, z] of [[13, 2], [11, 5], [7, 7.5], [3, 8.5]]) for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; soil.push(P(PX + r * Math.cos(a), PY + r * Math.sin(a), z)); }
  mk("path", { d: poly(hull(soil)) }, g);
  const stem = mk("path", {}, g);
  const leaves = LEAVES.map(() => ({ a: mk("path", {}, g), b: mk("path", { class: "nf lo" }, g) }));
  side(W - T, W);
  box(0, D - T, W, D, 1.5, 0, LIP);
  const trail = mk("path", { class: "nf dash" }, g);
  const env = mk("path", { class: "sil hi" }, g), flap = mk("path", { class: "nf lo" }, g);

  const t = spring(0);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const tall = lerp(17, 50 * grow, v), at = (f) => { const p = P(PX, PY, 8 + tall * f); return [p[0] + 5 * Math.sin(f * 3.4) * (0.4 + v), p[1]]; };
    const L = [], R = [];
    for (let i = 0; i <= 12; i++) { const p = at(i / 12), w = lerp(2.2, 1.1, i / 12); L.push([p[0] - w, p[1]]); R.unshift([p[0] + w, p[1]]); }
    stem.setAttribute("d", poly(L.concat(R)));
    leaves.forEach((l, i) => {
      const [f, sd, len, when] = LEAVES[i], k = clamp((v - when) * 1.7, 0, 1), n = len * S * k * lerp(0.75, 1.05, v), b = at(f);
      const ang = rad(sd === 0 ? -82 : sd > 0 ? -32 : -148), c = Math.cos(ang), s = Math.sin(ang), up = [], dn = [], mid = [];
      for (let j = 0; j <= 14; j++) {
        const q = j / 14, x = n * q, w = n * 0.25 * Math.sin(Math.PI * Math.pow(q, 0.8)), bend = sd * n * 0.16 * q * q;
        const pt = (o) => [b[0] + x * c - (o + bend) * s, b[1] + x * s + (o + bend) * c];
        up.push(pt(w)); dn.unshift(pt(-w)); if (q < 0.8) mid.push(pt(0));
      }
      l.a.setAttribute("d", k > 0.03 ? poly(up.concat(dn)) : "");
      l.b.setAttribute("d", k > 0.2 ? open(mid) : "");
    });
    // the envelope: flat over the lip, then up and away, turning to face us
    const path = (q) => [lerp(32, 12, q), 54 + 22 * Math.sin(q * 2.4) - 6 * q, 7.4 + 55 * Math.pow(q, 1.25)];
    const c = path(v), ph = rad(lerp(-5, 62, v)), be = rad(14 * v), hw = 19, hh = 12.5;
    const pt = (a, b, n = 0) => P(c[0] + a * hw * Math.cos(be), c[1] - b * hh * Math.cos(ph) - n * Math.sin(ph), c[2] + b * hh * Math.sin(ph) + a * hw * Math.sin(be) - n * Math.cos(ph));
    const edge = hull([0, 1.6].flatMap((n) => [pt(-1, -1, n), pt(1, -1, n), pt(1, 1, n), pt(-1, 1, n)]));
    env.setAttribute("d", poly(fillet(edge, edge.map(() => 2), 3)));
    flap.setAttribute("d", open([pt(-0.93, 0.9), pt(0, -0.12), pt(0.93, 0.9)]) + seg(pt(-0.93, -0.88), pt(-0.3, 0.12)) + seg(pt(0.93, -0.88), pt(0.3, 0.12)));
    const tr = [];
    for (let i = 0; i <= 20; i++) tr.push(P(...path((v * i) / 20)));
    trail.setAttribute("d", v > 0.15 ? open(tr) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 0), on = q && q[0] > -45 && q[0] < W + 20 && q[1] > -45 && q[1] < D + 30;
    t.t = on ? clamp((q[1] + 10) / D, 0, 1) : 0;
    read.textContent = !on ? "rest" : t.t < 0.35 ? "1 mail" : "0 mails";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { grow = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "emptyinbox",
  means: "An empty letter tray: towards the lip, the last envelope flies off and the plant rooted in the tray grows.",
  rules: [3, 5, 6, 8],
  range: [0.7, 1, 1.2],
  tour: [[186, 150], [177, 180], [167, 216], null],
  mount,
});
