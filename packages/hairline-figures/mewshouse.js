/**
 * Mews houses: a row of four small coach houses on a cobbled lane, each with
 * its own roof, broad coach doors below and a hayloft window above, and the
 * arch that closes the lane at its far end. The pointer picks a house: its
 * coach doors swing right out over the cobbles, its upper shutters open and
 * its roof lifts; the others follow less the farther along the row they are,
 * staggered from it. At rest one pair of doors stands half open, bright. The
 * slider is the stagger.
 *
 * The pattern: a row picked by the resting centre nearest the pointer's
 * screen x, which never moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;
/** The camera and a few builders that draw into k.to, back to front. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), k = { C, P, to: mk("g", {}, svg) };
  const soft = (v, r) => poly(fillet(v, v.map(() => r), 3)), all = (q) => q.map((a) => P(...a));
  k.group = (p) => (k.to = mk("g", {}, p));
  k.pth = (d, cls = "nf lo") => mk("path", { d, class: cls }, k.to);
  k.line = (q, cls) => k.pth(open(all(q)), cls);
  k.face = (q, cls = "", r = 1) => k.pth(soft(all(q), r), cls);
  k.block = (q, cls = "sil", r = 1.2) => k.pth(soft(hull(all(q)), r), cls);
  k.box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(k.to), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  k.onY = (y, x0, z0, x1, z1, cls, r) => k.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  k.onX = (x, y0, z0, y1, z1, cls, r) => k.face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, r);
  k.disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  k.cyl = (x, y, r, z0, z1, b = 0.8) => { const s = solid(k.to); put(s, prism(P, front, k.disc(x, y, r), r > 2 ? k.disc(x, y, r - b) : null, z0, z1)); return s; };
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  k.lathe = (x, y, prof, cls = "sil") => k.pth(poly(hull(prof.flatMap(([r, z]) => k.disc(x, y, Math.max(r, 0.2), 40).map((q) => P(q.u, q.v, z))))), cls);
  return k;
}
const D = 36, WIDE = 10.5, TALL = 21, LIFT = 15;
// each house: left side, right side, eaves, roof kind, rest angle of its doors
const ROW = [[0, 31, 42, "front", 14], [31, 64, 47, "flat", 0], [64, 95, 40, "dormer", 58], [95, 127, 45, "mansard", 8]], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const k = kit(svg, 1.66, [[-12, 82, -4], [134, -4, -4], [134, 82, -4], [-12, -4, -4], [16, 10, 78], [47, 4, 72]], 166), { P, box, line, pth } = k, g = k.to;
  box(-12, -4, 134, 82, -4, 0, 5, 1.4);
  // the cobbles, worn thin toward the edges, and the gutter down the middle
  for (let i = 0; i < 17; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 5) % 4) place(flatDot(g, k.C, 1.5, "dot off"), P(6 + i * 7.4 + (j % 2) * 3.6, 45 + j * 7.4, 0));

  const panes = (y, x0, z0, x1, z1) => { k.onY(y, x0, z0, x1, z1, "", 0.5); line([[(x0 + x1) / 2, y, z0], [(x0 + x1) / 2, y, z1]]); line([[x0, y, (z0 + z1) / 2], [x1, y, (z0 + z1) / 2]]); };
  const roof = {
    // a gable to the lane, its right slope in view
    front: (a, b, e) => {
      const m = (a + b) / 2, r = e + 21;
      k.face([[m, 0, r], [m, D + 2, r], [b, D + 2, e], [b, 0, e]], "sil");
      for (const t of [0.35, 0.68]) line([[m + (b - m) * t, 1, r - 21 * t], [m + (b - m) * t, D + 1, r - 21 * t]]);
      k.face([[a, D + 2, e], [m, D + 2, r], [b, D + 2, e]], "sil");
      line([[a + 3, D + 2, e + 1.6], [b - 3, D + 2, e + 1.6], [m, D + 2, r - 3.6], [a + 3, D + 2, e + 1.6]]);
      pth(poly(circ(2.6, 24).map((q) => P(m + q.u, D + 2, e + 8 + q.v))), "");
    },
    // a terrace behind a parapet, with two clipped trees
    flat: (a, b, e) => {
      box(a, 0, b, D + 1.5, e, e + 5, 0.6, 2.4);
      for (const [x, y] of [[a + 9, 11], [b - 8, 20]]) { k.cyl(x, y, 3.2, e + 5, e + 10); k.lathe(x, y, [[2, e + 10], [5, e + 14], [5, e + 17], [2, e + 21]]); }
    },
    // the ridge along the lane, a chimney behind it, a dormer in the slope
    dormer: (a, b, e) => {
      const r = e + 18, at = (x, y) => [x, y, r - (y - 17) * 0.86], m = (a + b) / 2;
      k.face([[b, 0, e], [b, 17, r], [b, D, e]], "sil");
      box(a + 3, 8, a + 11, 15, e + 6, r + 12, 0.6); for (const x of [a + 5, a + 9]) k.cyl(x, 11.5, 1.4, r + 12, r + 16);
      k.face([at(a, 17), at(b, 17), at(b, D + 2), at(a, D + 2)], "sil");
      for (const y of [23, 29]) line([at(a + 1, y), at(b - 1, y)]);
      box(m - 5, 22, m + 5, 33, e + 3, e + 13, 0.5, 0.4);
      k.face([[m, 18, e + 19], [m, 34, e + 19], [m + 6, 34, e + 13], [m + 6, 22, e + 13]], "sil", 0.6);
      k.face([[m - 6, 34, e + 13], [m, 34, e + 19], [m + 6, 34, e + 13]], "sil", 0.6);
      panes(33.2, m - 3.4, e + 5, m + 3.4, e + 12);
    },
    // steep slates to a flat top, two round-headed lights
    mansard: (a, b, e) => {
      const i = 5, t = e + 15;
      k.block([[a, 0, e], [b, 0, e], [b, D + 1.5, e], [a, D + 1.5, e], [a + i, i, t], [b - i, i, t], [b - i, D - i, t], [a + i, D - i, t]]);
      line([[a + i, D - i, t - 0.4], [b - i, D - i, t - 0.4], [b - i, i, t - 0.4]]); line([[b - i, D - i, t - 0.4], [b, D + 1.5, e]]);
      box(a + 8, 8, a + 16, 14, t, t + 9, 0.6); for (const x of [a + 10, a + 14]) k.cyl(x, 11, 1.4, t + 9, t + 13);
      for (const x of [a + 10, b - 10]) { box(x - 3.6, 28, x + 3.6, D + 0.6, e + 1, e + 10, 1.8, 0.5); panes(D + 0.6, x - 2.2, e + 2.6, x + 2.2, e + 8.6); }
    },
  };

  const houses = ROW.map(([a, b, e, kind, rest], i) => {
    const h = { i, rest, cx: a + 14, c: P(a + 16, D, 16)[0], t: tween(rest), up: tween(0), last: NaN, lid: NaN, e };
    box(a, 0, b, D, 0, e, 0.6, 0.7);
    line([[a, D, 25.4], [b, D, 25.4]]);
    // what the coach doors hide: the opening, its back wall and floor
    k.onY(D, h.cx - WIDE, 0, h.cx + WIDE, TALL, "sil", 0.5);
    line([[h.cx - WIDE, D, 0], [h.cx - WIDE, 20, 0], [h.cx + 4, 20, 0]]);
    k.box(h.cx - 7, 24, h.cx + 1, D - 2, 0, 5, 1.4);
    // the front door and its lamp, the hayloft window over the doors
    k.onY(D, b - 6.2, 0, b - 1.6, 15, "", 0.5); line([[b - 5.2, D, 8], [b - 2.6, D, 8], [b - 2.6, D, 13], [b - 5.2, D, 13], [b - 5.2, D, 8]]);
    panes(D, h.cx - 5, 28.5, h.cx + 5, e - 3);
    h.roof = k.group(g); roof[kind](a, b, e); k.to = g;
    return h;
  });
  // the arch at the end of the lane
  box(-9, D, -1, 79, 0, 40, 0.6);
  const arch = (r, n = 16) => [[58 - r, 0], ...Array.from({ length: n + 1 }, (_, i) => { const b = Math.PI * (1 - i / n); return [58 + r * Math.cos(b), 19 + r * Math.sin(b)]; }), [58 + r, 0]].map(([u, z]) => P(-1, u, z));
  pth(poly(arch(12)), "sil"); pth(open(arch(14.5)));
  line([[-9, 46, 0], [-9, 46, 25.6]].map(([x, y, z]) => [x, y + 8, z * 0.86]));
  box(-10, D, 0, 80, 40, 43, 0.8);
  k.block([[-9, 44, 43], [-1, 44, 43], [-9, 72, 43], [-1, 72, 43], [-9, 58, 54], [-1, 58, 54]]);
  line([[-1, 47, 44.4], [-1, 58, 51.4], [-1, 69, 44.4], [-1, 47, 44.4]]);
  k.lathe(-5, 58, [[0.8, 53], [2, 56], [2, 58], [0.5, 61]]);

  // the leaves, all in front of the walls: two coach doors and two shutters a house
  for (const h of houses) {
    h.leaves = [[-1, WIDE, 0, TALL], [1, WIDE, 0, TALL], [-1, 5, 28.5, h.e - 3], [1, 5, 28.5, h.e - 3]].map(([s, w, z0, z1], j) => ({ s, w, z0, z1, big: j < 2, el: pth("", "sil"), mark: pth("") }));
    box(h.cx - 6.5, D, h.cx + 6.5, D + 2.6, 25.6, 28, 0.8, 0.5);
  }
  const swing = (h, v) => {
    if (v === h.last) return;
    h.last = v;
    for (const f of h.leaves) {
      // a coach door shuts over its opening; a shutter starts half open and folds back to the wall
      const a = rad(f.big ? v : 95 + v * 0.6), q = (u, t) => P(h.cx + f.s * (f.w - u * f.w * Math.cos(a)), D + 0.3 + u * f.w * Math.sin(a), f.z0 + t * (f.z1 - f.z0));
      f.el.setAttribute("d", poly([q(0, 0.01), q(1, 0.01), q(1, 1), q(0, 1)]));
      f.mark.setAttribute("d", f.big ? open([q(0.12, 0.05), q(0.88, 0.05), q(0.88, 0.52), q(0.12, 0.52), q(0.12, 0.05), q(0.88, 0.52)]) + open([q(0.12, 0.6), q(0.88, 0.6), q(0.88, 0.94), q(0.12, 0.94), q(0.12, 0.6)]) : seg(q(0.1, 0.5), q(0.9, 0.5)));
    }
  };
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const h of houses) {
      swing(h, tval(h.t, now));
      const u = tval(h.up, now);
      if (u !== h.lid) { h.lid = u; h.roof.setAttribute("transform", `translate(0 ${(P(0, 0, u)[1] - P(0, 0, 0)[1]).toFixed(2)})`); }
      if (!tdone(h.t, now) || !tdone(h.up, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? Math.max(act, 0) : a;
    act = a;
    for (const h of houses) {
      const n = Math.abs(h.i - from), f = clamp(1 - n * 0.3, 0.15, 1);
      tset(h.t, a < 0 ? h.rest : 105 * f, now, n * stag);
      tset(h.up, a < 0 ? 0 : LIFT * f, now, n * stag);
      for (const l of h.leaves) if (l.big) l.el.classList.toggle("hi", h.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "105°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => pick(houses.reduce((b, h) => (Math.abs(h.c - p[0]) < Math.abs(houses[b].c - p[0]) ? h.i : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "mewshouse",
  means: "Four mews houses on a cobbled lane: the coach doors under the pointer swing out and its roof lifts, the others follow.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 120],
  tour: [[151, 190], [226, 220], [262, 235], null],
  mount,
});
