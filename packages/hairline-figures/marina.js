/**
 * Marina: a block of water with a floating pontoon down its middle and three
 * yachts moored on either side of it, bows out, finger pontoons between them.
 * The yachts near the pointer hoist their sails, the nearest one right up its
 * mast and bright, the others less the further off they lie. At rest one
 * yacht has its sails up and the rest are furled. The slider is how far along
 * the moorings the hoisting reaches.
 *
 * The pattern: a falloff on a spring per part (terrain); the hit is on the
 * deck's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.05, W = 104, D = 108, XS = [19, 52, 85], REST = [0.1, 0, 0.2, 0, 1, 0], FAV = 4;
const MAST = 47, MT = 19, DECK = 6;
/** The few solids this figure is built from, on one projection. */
function kit(P, front, S) {
  const sh = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (...pts) => open(pts.map((p) => P(...p)));
  const shape = (...pts) => poly(pts.map((p) => P(...p)));
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  /** A round solid from radius a at z0 to radius b at z1. */
  const cone = (x, y, a, b, z0, z1) => ({
    sil: poly(hull(ringAt(P, sh(circ(a, 28), x, y), z0).concat(ringAt(P, sh(circ(b, 28), x, y), z1)))),
    crease: b > 1 ? open(ringAt(P, run(sh(circ(b - 0.6, 28), x, y), front), z1)) : "",
  });
  /** A ball: its outline, and an arc of it (a0 to a1, degrees) drawn at k of its radius. */
  const ball = (x, y, z, r, k = 1, a0 = 0, a1 = 360) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i <= 28; i++) { const a = rad(a0 + (a1 - a0) * i / 28); pts.push([c[0] + r * S * k * Math.cos(a), c[1] + r * S * k * Math.sin(a)]); }
    return a1 - a0 === 360 ? poly(pts) : open(pts);
  };
  return { line, shape, path, box, cone, ball };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -6], [W, D, -6], [W, 0, -6], [0, D, -6], [XS[0], 28, MAST]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const { line, path, box, cone } = kit(P, front, S);

  box(g, 0, 0, W, D, -6, 0, 4, 1.2);
  path(g, "nf lo", [[30, 8], [66, 14], [95, 5], [7, 100], [38, 98], [69, 101], [96, 94]].map(([x, y]) =>
    line([x - 4, y, 0], [x - 2, y + 1, 0], [x, y, 0], [x + 2, y - 1, 0], [x + 4, y, 0])).join(""));

  const boats = [];
  function boat(k, x, stern, dir) {
    const grp = mk("g", {}, g), q = (u, t, z) => P(x + u, stern + dir * t, z);
    const half = [[5, 0], [6.6, 11], [5.4, 25], [0, 37]];
    const outline = (w, t0, t1) => fillet([...half, ...half.slice(0, 3).reverse().map(([u, t]) => [-u, t])].map(([u, t]) => [u * w, lerp(t0, t1, t / 37)]), [1.5, 9, 9, 1, 9, 9, 1.5], 6);
    const top = outline(1, 0, 37).map(([u, t]) => q(u, t, DECK)), foot = outline(0.72, 1.5, 32).map(([u, t]) => q(u, t, 0));
    const sil = path(grp, "sil", poly(hull(top.concat(foot))));
    path(grp, "nf lo", poly(outline(0.86, 1.2, 35).map(([u, t]) => q(u, t, DECK))) + poly([[-3, 3], [3, 3], [3, 11], [-3, 11]].map(([u, t]) => q(u, t, DECK))));
    const ys = [stern + dir * 14, stern + dir * 25].sort((a, b) => a - b);
    box(grp, x - 3.2, ys[0], x + 3.2, ys[1], DECK, DECK + 3.4, 2, 0.7);
    path(grp, "nf lo", open([q(0, 36, DECK), q(0, MT, MAST)]) + open([q(0, 0.5, DECK), q(0, MT, MAST)]));
    const jib = path(grp, "sil"), main = path(grp, "sil"), seams = path(grp, "nf lo");
    path(grp, "nf sil", open([q(0, MT, DECK + 3.4), q(0, MT, MAST)]) + open([q(0, MT, 12), q(0, 2, 12)]));
    boats.push({ k, x, y: stern + dir * 18, q, sil, jib, main, seams, s: spring(REST[k]), last: NaN });
  }
  const finger = (x, y0, y1) => { box(g, x - 1.8, y0, x + 1.8, y1, 0, 2.4, 1, 0.6); put(solid(g), cone(x, y0 < 50 ? y0 + 2 : y1 - 2, 1.3, 1.3, 2.4, 9)); };
  XS.forEach((x, k) => { boat(k, x, 46, -1); if (k < 2) finger(x + 16.5, 20, 49); });
  box(g, 1, 49, W - 1, 59, 0, 3, 1.5, 0.9);
  path(g, "nf lo", [11, 27, 44, 60, 77, 93].map((x) => line([x, 50, 3], [x, 58, 3])).join(""));
  XS.forEach((x, k) => { boat(k + 3, x, 62, 1); if (k < 2) finger(x + 16.5, 59, 88); });

  /** Hoists a yacht's two sails to s, 0 furled along the boom, 1 at the masthead. */
  function draw(b, s) {
    if (Math.abs(s - b.last) < 0.001) return;
    b.last = s;
    const { q } = b, head = lerp(14.4, MAST - 1.5, s), belly = [];
    for (let i = 0; i <= 10; i++) { const f = i / 10; belly.push(q(0, lerp(MT, 2.5, f) - 2.4 * s * Math.sin(Math.PI * f), lerp(head, 13.6, f))); }
    b.main.setAttribute("d", poly([q(0, MT, 12), ...belly, q(0, 2.5, 12)]));
    const at = (f) => [lerp(MT, 2.5, f) - 2 * s * Math.sin(Math.PI * f), lerp(head, 13.6, f)];
    b.seams.setAttribute("d", s < 0.3 ? "" : [0.36, 0.68].map((f) => { const [t, z] = at(f); return open([q(0, MT, z + 1.5), q(0, t + 0.6, z)]); }).join(""));
    b.jib.setAttribute("d", s < 0.06 ? "" : poly([q(0, 35, 7.5), q(0, lerp(35, MT + 1.6, s), lerp(8, MAST - 4, s)), q(0, MT + 1.6, 10.5)]));
  }
  const B = register(stage, (dt) => { let m = false; for (const b of boats) { if (stepS(b.s, dt)) m = true; draw(b, clamp(b.s.x, 0, 1)); } return m; });
  bag.add(B.unregister);

  function aim() {
    let near = FAV, bd = Infinity, n = 0;
    for (const b of boats) {
      const d = over ? Math.hypot(b.x - over[0], (b.y - over[1]) * 0.8) : 0;
      if (over && d < bd) { bd = d; near = b.k; }
      b.s.t = over ? clamp(1 - (d - 14) / reach, 0, 1) : REST[b.k];
      if (b.s.t > 0.45) n++;
    }
    for (const b of boats) for (const e of [b.sil, b.main, b.jib]) e.classList.toggle("hi", b.k === near);
    read.textContent = over ? n + (n === 1 ? " boat" : " boats") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 10); over = x < -22 || y < -22 || x > W + 16 || y > D + 16 ? null : [clamp(x, 10, W - 10), clamp(y, 20, D - 20)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "marina",
  means: "Six yachts moored along a floating pontoon: those near the pointer hoist their sails, the nearest all the way up its mast.",
  rules: [1, 3, 5, 6],
  range: [30, 78, 120],
  tour: [[120, 170], [200, 130], [280, 190], null],
  mount,
});
