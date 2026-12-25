/**
 * Escape room: a two-wall study with a writing desk, a wall safe, a clock and
 * a locked chest. The bookcase is a door: it swings on its left edge toward
 * the pointer and uncovers a stair behind the wall. At rest it stands ajar,
 * bright. The slider is how wide it goes.
 *
 * The pattern: a continuous aim on one hinge; the hit is the bearing from the
 * hinge on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, unproj, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, path, box, cyl };
}

/** The springs of one moving thing; goal(p) gives their targets, or the rest with no pointer. */
function drive({ stage, svg, read, value, rest, goal, draw, say }) {
  const bag = disposer();
  let reach = value, last = null, was = "";
  const sp = rest.map((v) => spring(v));
  const paint = () => { const v = sp.map((s) => s.x), k = v.join(); if (k !== was) { was = k; draw(v); } };
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of sp) if (stepS(s, dt)) m = true;
    paint();
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const t = p ? goal(p, reach, sp.map((s) => s.t)) : rest;
    t.forEach((v, i) => { sp[i].t = v; });
    read.textContent = p ? say(t) : "rest";
    B.wake();
  }
  paint();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const HX = 44, BW = 42, BD = 10, BH = 66, REST = 24;
/** Books on a shelf: each one's width and height, as they stand. */
const BOOKS = [[4, 10], [5, 12], [3, 9], [6, 11.5], [4, 12], [3.5, 8.5], [5, 11], [4.5, 12]];

function mount({ stage, svg, read }, value) {
  const { C, P, front, g, X, Y, line, rect, oval, path, box, cyl } = kit(svg, 1.8, 108, 100, 78);

  // the way through: an opening in the wall, its side, and stairs going up
  const W = Y(0), x0 = HX, x1 = HX + BW, top = 64;
  line(g, rect(W, x0, 0, x1, top, 1.5), "sil");
  const deep = [];
  for (let i = 0; i < 5; i++) {
    const d = 3 + i * 6.5, z = i * 7.4 + 0.816 * d, z2 = z + 7.4;
    deep.push([x0 + d, z], [x0 + d, z2]);
    line(g, seg(W(x0 + d, z), W(x1, z)) + seg(W(x0 + d, z2), W(x1, z2)), "nf");
  }
  line(g, path(W, deep), "nf");
  line(g, seg(W(x0 + 29, 60), W(x0 + 29, top)));
  // stone joints round the opening
  line(g, rect(W, x1 + 2.5, 0.5, x1 + 8, top + 5, 1) + [12, 25, 38, 51].map((z) => seg(W(x1 + 2.5, z), W(x1 + 8, z))).join(""));

  // the safe and the clock on the other wall
  box(g, 0, 8, 5, 34, 30, 56, 2, 1);
  line(g, rect(X(5), 11, 33, 31, 53, 1.4), "nf");
  line(g, oval(X(5), 19, 43, 5.4), "nf");
  line(g, oval(X(5), 19, 43, 2) + seg(P(5, 27, 38), P(5, 27, 48)));
  line(g, oval(X(0), 68, 56, 12), "sil");
  line(g, oval(X(0), 68, 56, 9.6) + path(X(0), [[68, 63], [68, 56], [73, 53]]));

  // the desk: a pedestal of drawers, a top, an open book and a candlestick
  box(g, 5, 46, 25, 62, 0, 20, 1.4);
  box(g, 5, 78, 25, 94, 0, 20, 1.4);
  for (const y of [46, 78]) for (const z of [2.5, 11]) {
    line(g, rect(X(25), y + 2, z, y + 14, z + 7, 0.8));
    place(mk("circle", { r: 1.3, class: "dot off" }, g), P(25, y + 8, z + 3.5));
  }
  box(g, 2, 43, 28, 97, 20, 23, 2, 1.2);
  line(g, poly([[8, 62], [22, 62], [22, 72], [22, 82], [8, 82], [8, 72]].map(([x, y]) => P(x, y, y === 72 ? 23.6 : 25))), "");
  line(g, seg(P(8, 72, 23.6), P(22, 72, 23.6)) + [11.5, 15, 18.5].map((x) => seg(P(x, 64, 25), P(x, 70, 24)) + seg(P(x, 74, 24), P(x, 80, 25))).join(""));
  cyl(g, 14, 52, 4, 23, 24.4, 0.8);
  cyl(g, 14, 52, 1.6, 24.4, 36, 0);
  const f = P(14, 52, 37);
  line(g, poly(fillet([[f[0] - 2.8, f[1]], [f[0], f[1] - 9], [f[0] + 2.8, f[1]], [f[0], f[1] + 2]], [3, 0.6, 3, 2], 5)), "");

  // the bookcase, turned about its left edge: whichever long side faces us shows its books
  const grp = mk("g", {}, g), shell = solid(grp), shelves = line(grp, "", "nf"), spines = line(grp, "");
  const [ring, inner] = rings(0, 0, BW, BD, 1, 1.2);
  function draw([deg]) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const T = (r) => r.map((q) => ({ u: HX + q.u * c - q.v * s, v: 1 + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(shell, prism(P, front, T(ring), T(inner), 0, BH));
    const b = c > s ? BD : 0, M = (u, z) => P(HX + u * c - b * s, 1 + u * s + b * c, z);
    let d = "", e = "";
    for (let r = 0; r < 4; r++) {
      const z = 3 + r * 15.5;
      d += rect(M, 2.4, z, BW - 2.4, z + 13.6, 0.6);
      let u = 4 + (r % 2) * 2;
      for (let k = 0; k < 7; k++) {
        const [w, h] = BOOKS[(k + r * 3) % 8];
        if (u + w > BW - 3 || (r === 1 && k === 4)) break;
        e += poly([M(u, z), M(u, z + h), M(u + w, z + h), M(u + w, z)]);
        u += w;
      }
    }
    shelves.setAttribute("d", d);
    spines.setAttribute("d", e);
  }
  shell.sil.classList.add("hi");

  // the chest: a box with a barrel lid, two straps and a three-dial padlock
  const K = [50, 54, 92, 80], lid = (x) => [[x, 54, 17], ...Array.from({ length: 13 }, (_, i) => { const t = (Math.PI * i) / 12; return [x, 67 - 13.6 * Math.cos(t), 19 + 11 * Math.sin(t)]; }), [x, 80, 17]].map((q) => P(...q));
  box(g, ...K, 0, 18, 1.6, 0);
  line(g, poly(hull([...lid(49), ...lid(93)])), "sil");
  line(g, open(lid(93)), "nf");
  for (const x of [57, 85]) for (const w of [-1.8, 1.8]) line(g, open(lid(x + w).slice(6)) + seg(P(x + w, 80, 17), P(x + w, 80, 1)));
  line(g, seg(P(50, 80.6, 18.6), P(92, 80.6, 18.6)), "nf");
  line(g, open(Array.from({ length: 13 }, (_, i) => { const t = (Math.PI * i) / 12; return P(71 + 4 * Math.cos(t), 82, 15 + 6 * Math.sin(t)); })), "nf sil");
  box(g, 64.5, 80.5, 77.5, 85, 4, 15, 1.4, 0.8);
  for (const x of [67.6, 71, 74.4]) line(g, rect(Y(85), x - 1.2, 6.5, x + 1.2, 12.5, 0.6), "nf");

  return drive({
    stage, svg, read, value, rest: [REST], draw, say: ([a]) => Math.round(a) + "°",
    goal: (p, k) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      return [clamp((Math.atan2(y - 1, x - HX) * 180) / Math.PI, 4, 100) * k];
    },
  });
}

hairline({
  name: "escaperoom",
  means: "An escape room study: the bookcase swings toward the pointer on its hinge and uncovers a hidden stair in the wall.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.05],
  tour: [[203, 213], [309, 228], [157, 215], null],
  mount,
});
