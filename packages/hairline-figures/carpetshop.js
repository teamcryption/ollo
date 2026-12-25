/**
 * Carpet shop: a two-wall shop with a stack of six fringed rugs on a pallet,
 * carpet rolls standing along one wall and three rugs hung on the other. As
 * the pointer goes in over the stack the rugs turn back one after another and
 * show the pattern below. At rest the top rug is turned back a little, bright.
 * The slider is how far they turn.
 *
 * The pattern: a continuous turn from the pointer's place on the resting
 * stack's top plane, one spring per rug, each rug a step behind the one above.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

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
  const ring = (x, y, r, z) => circ(r, 40).map((q) => P(x + q.u, y + q.v, z));
  // a solid of revolution, convex: the hull of its rings [r, z]
  const turn = (x, y, prof) => poly(hull(prof.flatMap(([r, z]) => ring(x, y, r, z))));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p), at = (q) => circ(q, 56).map((e) => ({ ...e, u: e.u + x, v: e.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, path, ring, turn, box, cyl };
}

/** One spring per part; aimAt(p, reach) gives the chosen part and every target, from resting places only. */
function field({ stage, svg, read, value, parts, fav, unit, aimAt }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && aimAt(p, reach), act = w ? w.act : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? w.to[i] : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const X0 = 32, X1 = 97, Y0 = 32, Y1 = 80, L = X1 - X0, N = 6, T = 2.4, BASE = 5, FLAT = 13, BEND = 15, STEP = 21;
const TURN = Math.atan(0.816); // past this slope a sheet shows the viewer its back
const REST = [0, 0, 0, 0, 10, 42];
const line2 = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const loop = (pts) => pts.flatMap((p, i) => line2(p, pts[(i + 1) % pts.length]));
/** The patterns, in fractions of a rug: along it, across it. */
const frame = (i, j) => loop([[i, j], [1 - i, j], [1 - i, 1 - j], [i, 1 - j]]);
const gem = (c, a, b) => loop([[c - a, 0.5], [c, 0.5 - b], [c + a, 0.5], [c, 0.5 + b]]);
const PATTERNS = [
  [frame(0.06, 0.09), gem(0.5, 0.36, 0.34), gem(0.5, 0.2, 0.2)],
  [frame(0.06, 0.09), ...[0.22, 0.36, 0.5, 0.64, 0.78].map((s) => line2([s, 0.09], [s, 0.91]))],
  [frame(0.06, 0.09), gem(0.28, 0.16, 0.3), gem(0.72, 0.16, 0.3)],
  [frame(0.06, 0.09), frame(0.16, 0.22), gem(0.5, 0.24, 0.2)],
  [frame(0.06, 0.09), ...[0.3, 0.5, 0.7].map((v) => Array.from({ length: 61 }, (_, i) => [0.06 + (0.88 * i) / 60, v + 0.07 * (1 - 2 * Math.abs(((i / 10) % 2) - 1))]))],
  [frame(0.06, 0.09), frame(0.13, 0.18), gem(0.5, 0.28, 0.26), gem(0.5, 0.13, 0.13)],
];

function mount({ stage, svg, read }, value) {
  const { C, P, g, X, Y, line, rect, path, box, cyl } = kit(svg, 1.86, 106, 98, 80);
  // three rugs on a rail along the far wall
  [[16, 24, 0], [45, 17, 4], [74, 26, 2]].forEach(([x, z, k]) => {
    const w = 26, M = (s, v) => P(x + v * w, 2.4, 73 - s * (73 - z));
    line(g, Array.from({ length: 10 }, (_, i) => seg(P(x + 1 + (i * (w - 2)) / 9, 2.4, z), P(x + 1 + (i * (w - 2)) / 9, 2.4, z - 3.4))).join(""));
    line(g, rect(Y(2.4), x, z, x + w, 73, 1), "sil");
    line(g, PATTERNS[k].map((q) => open(q.map(([s, v]) => M(s, v)))).join(""));
  });
  box(g, 11, 1, 104, 4, 72.4, 75, 1, 0.6);
  // the rolls along the other wall, each end wound
  [[46, 5.4], [60, 5], [52, 6], [66, 5.2], [44, 5.6], [57, 5.8], [40, 5]].reduce((y, [h, r], k) => {
    y += r;
    cyl(g, 8, y, r, 0, h, 0);
    line(g, open(Array.from({ length: 61 }, (_, i) => { const t = (i / 60) * 5 * Math.PI, q = (r - 1.2) * (1 - (0.82 * i) / 60); return P(8 + q * Math.cos(t), y + q * Math.sin(t), h); })));
    for (const z of k % 2 ? [h * 0.3, h * 0.3 + 3, h * 0.72] : [h * 0.22, h * 0.6, h * 0.6 + 3]) line(g, open(Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (i / 12 - 0.25); return P(8 + r * Math.cos(t), y + r * Math.sin(t), z); })));
    return y + r + 1.4;
  }, 7);
  // the pallet, then the stack: what lies face up from the bottom rug, what is turned over from the top one
  box(g, X0 - 3, Y0 - 3, X1 + 3, Y1 + 3, 0, BASE, 2, 1);
  const sheet = (p) => { const e = mk("g", {}, p); return { fringe: line(e, ""), face: line(e, "", "sil"), marks: line(e, ""), edge: line(e, "", "fo"), rim: line(e, "", "nf sil") }; };
  const ups = mk("g", {}, g), downs = mk("g", {}, g);
  const A = REST.map(() => sheet(ups)), O = REST.map(() => sheet(downs)).reverse();
  const parts = REST.map((rest, k) => ({
    rest, hi: [A[k].face, A[k].rim, O[k].face, O[k].rim],
    draw(deg) {
      const a = Math.max(0, deg) * Math.PI / 180, z0 = BASE + k * T, c = a / BEND;
      // the sheet's lower side, s along it: flat, then one bend, then straight
      const at = (s) => {
        const u = clamp(s - FLAT, 0, BEND), w = Math.max(0, s - FLAT - BEND), h = u * c;
        return [X0 + Math.min(s, FLAT) + (c > 1e-4 ? Math.sin(h) / c : u) + w * Math.cos(h), z0 + (c > 1e-4 ? (1 - Math.cos(h)) / c : 0) + w * Math.sin(h), h];
      };
      const M = (s, y, up) => { const [x, z, h] = at(s), t = up * (T - 0.2); return P(x - t * Math.sin(h), y, z + t * Math.cos(h)); };
      const cut = a <= TURN ? L : FLAT + TURN / c;
      const some = (s0, s1) => Array.from({ length: 31 }, (_, i) => s0 + ((s1 - s0) * i) / 30);
      const lay = (e, s0, s1, up) => {
        const s = s1 - s0 > 0.01 ? some(s0, s1) : [], far = s.map((q) => M(q, Y0, up)), near = s.map((q) => M(q, Y1, up)), last = s1 === L && s.length;
        e.face.setAttribute("d", s.length ? poly([...far, ...near.reverse()]) : "");
        const under = s.map((q) => M(q, Y1, 0)), over = s.map((q) => M(q, Y1, 1));
        const end = last && a < 2.2 ? [M(L, Y0, 0), M(L, Y0, 1), M(L, Y1, 1), M(L, Y1, 0)] : null;
        e.rim.setAttribute("d", s.length ? open(over) + open(under) + (s0 ? "" : seg(over[0], under[0])) + (last ? seg(M(L, Y1, 0), M(L, Y1, 1)) : "") + (end ? poly(end) : "") : "");
        e.edge.setAttribute("d", s.length ? poly([...over, ...under.reverse()]) + (end ? poly(end) : "") : "");
        e.fringe.setAttribute("d", last ? Array.from({ length: 15 }, (_, i) => { const y = Y0 + 1 + (i * (Y1 - Y0 - 2)) / 14; return seg(M(L, y, 0.5), M(L + 2.8, y, 0.5)); }).join("") : "");
        let d = "";
        if (s.length) for (const q of up ? PATTERNS[k] : [frame(0.05, 0.07)]) {
          let run = [];
          for (const [u, v] of [...q, [-1, 0]]) {
            if (u >= 0 && u * L >= s0 && u * L <= s1) run.push(M(u * L, Y0 + v * (Y1 - Y0), up));
            else { if (run.length > 1) d += open(run); run = []; }
          }
        }
        e.marks.setAttribute("d", d);
      };
      lay(A[k], 0, cut, 1); lay(O[k], cut, L, 0);
    },
  }));
  const aimAt = (p, reach) => {
    const [x] = unproj(C, p[0], p[1], BASE + N * T), top = reach * (40 + 100 * clamp((X1 - x) / (L * 0.8), 0, 1));
    return { act: N - 1, to: parts.map((_, k) => (k ? Math.max(0, top - STEP * (N - 1 - k)) : 0)) };
  };
  return field({ stage, svg, read, value, parts, fav: N - 1, unit: "°", aimAt });
}

hairline({
  name: "carpetshop",
  means: "A carpet shop cut open: the rugs on the stack turn back one after another under the pointer and show the pattern below.",
  rules: [1, 2, 3, 5],
  range: [0.6, 1, 1.1],
  tour: [[250, 230], [215, 215], [180, 200], null],
  mount,
});
