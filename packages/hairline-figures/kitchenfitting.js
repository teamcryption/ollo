/**
 * Kitchen fitting: two walls with a hanging rail, the wall cupboards hooked on
 * it round a chimney hood, and a run of open-topped base units below. The
 * L-shaped worktop, with its cut-outs for sink and hob, follows the pointer:
 * the higher the pointer, the higher it is held above the units, and it
 * settles back down on them. At rest it is seated, bright. The slider is how
 * quickly it follows.
 *
 * The pattern: one continuous input on one spring; the hit is the pointer's
 * height on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, round things, panes and L-shaped tops. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (pts, r = 1) => poly(fillet(W3(pts), pts.map(() => r * S), 3));
  const rod = (pts) => open(W3(pts));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8, s = solid(p)) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8, s = solid(p)) => { put(s, prism(P, front, at(x, y, r), b ? at(x, y, r - b) : null, z0, z1)); return s; };
  return { C, P, g, W3, line, pane, rod, box, at, cyl };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const LX = 112, LY = 92, WH = 80, D = 25, ZT = 27, TH = 3, MAX = 21, EX = 106, EY = 86;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, pane, rod, box } = kit(svg, 1.86, [[-3, -3, WH], [LX, LY, -4], [LX, -3, -4], [-3, LY, -4]]);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => pane([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => pane([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const flat = (z, x0, y0, x1, y1, r = 1) => pane([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  box(g, -3, -3, LX, LY, -4, 0, 2, 1.2);
  box(g, -3, -3, LX, 0, 0, WH, 1, 0.8);
  box(g, -3, -3, 0, LY, 0, WH, 1, 0.8);

  // the window over the sink, and the rail on both walls
  line(g, fx(0, 50, 37, 82, 68, 1), "sil");
  line(g, fx(0, 52.4, 39.4, 65, 65.6)); line(g, fx(0, 67, 39.4, 79.6, 65.6));
  box(g, 0, 0, 1.6, LY - 3, 73, 75.4, 0.4, 0); box(g, 0, 0, LX - 3, 1.6, 73, 75.4, 0.4, 0);

  // the wall cupboards on the rail, and the chimney hood between them
  box(g, 0, 0, 12, 46, 51, 76, 1, 0.8);
  line(g, fx(12, 14, 53, 29, 74) + fx(12, 30.4, 53, 44.6, 74)); line(g, rod([[12.4, 27, 55], [12.4, 27, 60]]) + rod([[12.4, 32.4, 55], [12.4, 32.4, 60]]), "nf");
  box(g, 12.4, 0, 44, 12, 51, 76, 1, 0.8);
  line(g, fy(12, 14, 53, 28, 74) + fy(12, 29.4, 53, 42.4, 74)); line(g, rod([[26, 12.4, 55], [26, 12.4, 60]]) + rod([[31.4, 12.4, 55], [31.4, 12.4, 60]]), "nf");
  box(g, 58, 0, 68, 8, 60, WH - 1, 0.8, 0.6);
  line(g, poly(hull(ringAt(P, rrect(48, 0, 78, 16, 1.4, 4), 53).concat(ringAt(P, rrect(48, 0, 78, 16, 1.4, 4), 55.4), ringAt(P, rrect(58, 0, 68, 8, 1, 4), 61)))), "sil");
  line(g, rod([[49, 16, 55.4], [77, 16, 55.4], [78, 15, 55.4], [78, 1, 55.4]]));
  box(g, 82, 0, 108, 12, 51, 76, 1, 0.8);
  line(g, fy(12, 84, 53, 106, 74)); line(g, rod([[86.4, 12.4, 55], [86.4, 12.4, 60]]), "nf");

  // an L-shaped slab: its whole outline in one path, and the crease along its open edge
  const ell = (x1, y1, d, z0, z1) => poly(fillet([[0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x1, d, z0], [d, d, z0], [d, y1, z0], [0, y1, z0], [0, y1, z1]].map((q) => P(...q)), [0, 1, 1, 2, 2, 2, 1, 1], 3));
  const lip = (x1, y1, d, z, b) => rod([[x1 - b, 1, z], [x1 - b, d - b, z], [d - b, d - b, z], [d - b, y1 - b, z], [1, y1 - b, z]]);

  // the base units: an open-topped L with its partitions, doors and drawers
  line(g, ell(EX - 1, EY - 1, D - 2, 0, ZT), "sil");
  for (const [x0, y0, x1, y1] of [[2, 2, 27, 21.4], [29, 2, 49, 21.4], [51, 2, 77, 21.4], [79, 2, 103.4, 21.4], [2, 24, 21.4, 47], [2, 49, 21.4, 83.4]]) {
    line(g, flat(ZT, x0, y0, x1, y1, 0.8), "");
    line(g, rod([[x0 + 0.6, y0 + 0.6, ZT - 1], [x0 + 0.6, y0 + 0.6, ZT - Math.min(7, (y1 - y0) * 0.3)]]));
  }
  const F = D - 2;
  line(g, rod([[EX - 1, F, 4], [F, F, 4], [F, EY - 1, 4]]));
  line(g, fy(F, 29.6, 5.6, 49, ZT - 1.6) + fy(F, 51, 5.6, 77, 15) + fy(F, 51, 16.4, 77, ZT - 1.6) + fy(F, 79, 5.6, 103, ZT - 1.6) + fx(F, 29.6, 5.6, 47, ZT - 1.6) + fx(F, 49, 5.6, 65.4, ZT - 1.6) + fx(F, 67, 5.6, 83, ZT - 1.6), "");
  line(g, rod([[58, F, 21.6], [70, F, 21.6]]) + rod([[58, F, 11.6], [70, F, 11.6]]) + rod([[46.4, F, 17], [46.4, F, 22]]) + rod([[81.6, F, 17], [81.6, F, 22]]) + rod([[F, 44.4, 17], [F, 44.4, 22]]) + rod([[F, 63, 17], [F, 63, 22]]) + rod([[F, 69.4, 17], [F, 69.4, 22]]), "nf");

  // the worktop: slab, crease, the hob and the sink let into it
  const top = mk("g", {}, g), slab = line(top, "", "sil"), edge = line(top, ""), hob = line(top, "", ""), rims = line(top, ""), sink = line(top, "", ""), bowl = line(top, ""), tap = line(top, "", "nf sil");
  const oval = (x, y, r, z) => poly(hull(ringAt(P, circ(r, 24).map((q) => ({ u: q.u + x, v: q.v + y })), z)));
  slab.classList.add("hi");
  function draw(h) {
    const z0 = ZT + h, z = z0 + TH;
    slab.setAttribute("d", ell(EX, EY, D, z0, z));
    edge.setAttribute("d", lip(EX, EY, D, z, 1.1));
    hob.setAttribute("d", flat(z, 52, 4, 76, 21, 1.2));
    rims.setAttribute("d", [[58, 8.4, 2.6], [69.4, 8.4, 3.2], [58, 16.4, 3.2], [69.4, 16.4, 2.6]].map(([x, y, r]) => oval(x, y, r, z)).join(""));
    sink.setAttribute("d", flat(z, 6.6, 52, 20.6, 80, 2));
    bowl.setAttribute("d", flat(z, 8.2, 53.6, 19, 68, 1.6) + [71, 73.6, 76.2].map((y) => rod([[8.6, y, z], [18.6, y, z]])).join(""));
    tap.setAttribute("d", open(fillet([[3.6, 61, z], [3.6, 61, z + 9], [11, 61, z + 9], [11, 61, z + 6]].map((q) => P(...q)), [0, 4, 4, 0], 4)));
  }

  // the toolbox and the spirit level left on the floor
  box(g, 70, 58, 94, 70, 0, 9, 1.4, 1); line(g, rod([[70.6, 70, 6], [93, 70, 6], [94, 69, 6], [94, 58.6, 6]]));
  line(g, pane([[75, 64, 9], [75, 64, 14], [89, 64, 14], [89, 64, 9]], 1), "nf sil");
  box(g, 46, 78, 84, 81, 0, 4, 0.5, 0.6); line(g, fy(81, 62, 1, 68, 3, 0.6), "");

  const sp = spring(0, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (sp.x !== last) draw((last = sp.x)); return m; });
  bag.add(B.unregister);
  const low = P(D, D, ZT)[1] + 34;
  function aim(p) {
    sp.t = p ? clamp((low - p[1]) / 4, 3, MAX) : 0;
    read.textContent = p ? Math.round(sp.t * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "kitchenfitting",
  means: "A kitchen being fitted: the worktop is held above its open units as high as the pointer, then settles back onto them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[211, 139], [147, 120], [250, 180], null],
  mount,
});
