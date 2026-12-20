/**
 * Bathroom showroom: a two-wall showroom with a corner shower of reeded glass,
 * a vanity with a bowl basin under a round mirror, a tub with its tap
 * and a round soaking tub, on plinths of different heights. The
 * shower's two doors slide away from the corner, and the vanity's drawers come
 * out. At rest one door stands ajar, bright. The slider is how far they go.
 *
 * The pattern: a falloff over four sliding parts, one spring each; the hit is
 * the nearest resting part on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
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

/** A falloff on screen from the pointer to each part's resting place. */
const nearest = (parts, max, span, far) => (p, reach) => {
  const d = parts.map((q) => Math.hypot(q.at[0] - p[0], q.at[1] - p[1])), near = Math.min(...d);
  return { act: d.indexOf(near), to: d.map((v) => max * reach * clamp(1 - (v - near) / span, far, 1)) };
};

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, Y, Z, line, rect, oval, path, ring, turn, box, cyl } = kit(svg, 1.86, 106, 98, 80);
  const tub = (x0, y0, x1, y1, z0, z1, foot) => {
    const at = (i, z) => rrect(x0 + i, y0 + i, x1 - i, y1 - i, (y1 - y0) / 2 - i, 14).map((q) => P(q.u, q.v, z));
    line(g, poly(hull([...at(foot, z0), ...at(foot * 0.4, (z0 + z1) / 2), ...at(0, z1 - 1), ...at(0, z1)])), "sil");
    line(g, poly(at(2, z1)));
    line(g, poly(at(4.4, z1 - 0.4)));
  };
  // the shower: tiled corner, tray, riser with a rain head
  const S = 54, HT = 64;
  let tiles = "";
  for (let z = 14; z < 74; z += 12) tiles += path(X(0), [[0, z], [S, z]]) + path(Y(0), [[0, z], [S, z]]);
  for (const u of [18, 36]) tiles += path(X(0), [[u, 4], [u, 74]]) + path(Y(0), [[u, 4], [u, 74]]);
  line(g, tiles);
  box(g, 0, 0, S, S, 0, 4, 3, 1.4);
  line(g, oval(Z(4), 27, 27, 3.4) + oval(Z(4), 27, 27, 1.4));
  cyl(g, 3, 27, 1, 20, 66, 0);
  box(g, 1, 23, 4.6, 31, 26, 29.6, 1);
  box(g, 2, 26, 22, 28, 65, 67, 0.8, 0);
  line(g, turn(21, 27, [[2, 65], [9, 62.6], [9, 61.4]]), "sil");
  line(g, poly(ring(21, 27, 7, 62.9)));

  // a reeded pane: frame, then its reeds; along x on y = S, or along y on x = S
  const pane = (p, along, off) => {
    const s = solid(p), reeds = line(p, ""), pull = line(p, "", "");
    return { s, pull, at(u, w, handle) {
      const M = along ? Y(S + off) : X(S + off), B = along ? Y(S + off - 1.6) : X(S + off - 1.6);
      const o = rrect(u, 4, u + w, HT, 0.9, 3);
      put(s, { sil: poly(hull([...o.map((q) => M(q.u, q.v)), ...o.map((q) => B(q.u, q.v))])), crease: rect(M, u + 1.6, 5.6, u + w - 1.6, HT - 1.6) });
      reeds.setAttribute("d", [1, 2, 3, 4].map((i) => path(M, [[u + (w * i) / 5, 8], [u + (w * i) / 5, HT - 4]])).join(""));
      pull.setAttribute("d", handle ? rect(M, u + w - 4.4, 28, u + w - 2.6, 42, 0.9) : "");
    } };
  };
  const door = (along, rest) => {
    const e = mk("g", {}, g);
    pane(e, along, 0).at(0, 27, false);
    const d = pane(e, along, 2.4);
    return { at: (along ? Y(S) : X(S))(40, 34), rest, hi: [d.s.sil, d.pull], draw: (cm) => d.at(27 - cm * 0.32, 26, true) };
  };

  // along the far wall: a round mirror, then the plinth with the vanity
  line(g, oval(Y(0), 82, 59, 14), "sil"); line(g, oval(Y(0), 82, 59, 12.4) + path(Y(0), [[76, 56], [83, 66]]) + path(Y(0), [[81, 54], [87, 62]]));
  box(g, 59, 0, 106, 34, 0, 6, 2, 1.2);
  const drawers = [];
  const vanity = () => {
    box(g, 64, 2, 101, 21, 10, 30, 1.2, 0.7);
    for (const x of [65.4, 83.2]) {
      const e = mk("g", {}, g), s = solid(e), top = line(e, ""), knob = line(e, "");
      drawers.push({ at: P(x + 8, 21, 20), rest: x > 80 ? 8 : 0, hi: [s.sil], draw(cm) {
        const y = 21.4 + cm * 0.17, [r, i] = rings(x, 20, x + 16.4, y, 0.5, 0.3);
        put(s, prism(P, front, r, i, 12, 27));
        top.setAttribute("d", y > 24 ? rect(Z(27), x + 1.6, 21.4, x + 14.8, y - 1.6, 0.5) : "");
        knob.setAttribute("d", rect(Y(y), x + 4.6, 21, x + 11.8, 22.8, 0.9));
      } });
    }
    box(g, 62.6, 0, 102.4, 22.6, 30, 32.6, 1.2);
    cyl(g, 82, 4, 1, 32.6, 43, 0);
    box(g, 81, 3, 83, 12, 42, 44, 0.8, 0);
    line(g, turn(82, 13, [[5, 32.6], [8.6, 36], [9.6, 39]]), "sil");
    line(g, poly(ring(82, 13, 8.2, 39)));
  };
  vanity();
  const doorY = door(true, 10), doorX = door(false, 34);
  cyl(g, S + 1, S + 1, 1.5, 4, HT + 1, 0.6);
  // the front: a tub with its tap on a low plinth, the round soaking tub before the shower
  box(g, 62, 48, 104, 92, 0, 4, 2, 1.2);
  cyl(g, 83, 52, 0.9, 4, 27, 0);
  tub(65, 55, 101, 79, 4, 20, 4);
  box(g, 82, 51.2, 84, 61, 26, 28, 0.8, 0);
  const R = [26, 79];
  cyl(g, ...R, 17, 0, 3, 1);
  line(g, turn(...R, [[11, 3], [14, 10], [15, 19], [15, 20]]), "sil");
  line(g, poly(ring(...R, 13, 20))); line(g, poly(ring(...R, 11, 19.4)));
  const parts = [doorY, doorX, ...drawers];
  return field({ stage, svg, read, value, parts, fav: 1, unit: " cm", aimAt: nearest(parts, 78, 150, 0.1) });
}

hairline({
  name: "bathroomshowroom",
  means: "A bathroom showroom cut open: the corner shower's glass doors slide back under the pointer and the vanity drawers come out.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.06],
  tour: [[140, 170], [215, 190], [275, 170], null],
  mount,
});
