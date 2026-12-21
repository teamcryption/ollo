/**
 * Floor laying: the corner of a room with a tall window and a panelled door,
 * and a herringbone floor going down from the far corner. The pointer says
 * how far the floor has got: boards slide into the pattern up to it, the
 * nearest to the wet edge first, and the stack waiting on the bare floor gets
 * lower. At rest the floor is part laid and its last board is bright. The
 * slider is the stagger.
 *
 * The pattern: a field of tweens staggered from the working edge; the hit is
 * on the floor's plane, which never moves.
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
const W = 9, N = 12, L = W * N, WH = 62, REST = 96, MIN = 40, MAX = 158, SK = 1.8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { C, P, g, line, pane, rod, box } = kit(svg, 1.8, [[-3, -3, WH], [L + 2, L + 2, -5], [L + 2, -3, -5], [-3, L + 2, -5]]);
  const fy = (x0, z0, x1, z1, r = 0.8, y = 0) => pane([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (y0, z0, y1, z1, r = 0.8, x = 0) => pane([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  box(g, -3, -3, L + 2, L + 2, -5, 0, 2, 1.2);
  box(g, -3, -3, L + 2, 0, 0, WH, 1, 0.8);
  box(g, -3, -3, 0, L + 2, 0, WH, 1, 0.8);

  // the tall window with its sill, the panelled door in its frame, the skirting
  line(g, fx(32, 14, 78, 54, 1), "sil");
  for (const y of [34.4, 56]) { line(g, fx(y, 16.4, y + 19.6, 40), ""); line(g, fx(y, 42, y + 19.6, 51.6), ""); }
  box(g, 0, 29, 4, 81, 11.4, 14, 0.8, 0.6);
  line(g, pane([[58, 0, 0], [58, 0, 53], [94, 0, 53], [94, 0, 0]], 0.6), "sil");
  line(g, pane([[61.4, 0, 0], [61.4, 0, 50], [90.6, 0, 50], [90.6, 0, 0]], 0.5), "");
  line(g, fy(65, 28, 74.6, 46) + fy(77.4, 28, 87, 46) + fy(65, 5, 74.6, 20) + fy(77.4, 5, 87, 20)); line(g, rod([[63.6, 0.6, 24], [69, 0.6, 24]]), "nf sil");
  line(g, rod([[0, L + 1, 5.4], [0, 0, 5.4], [57.6, 0, 5.4]]) + rod([[94.6, 0, 5.4], [L + 1, 0, 5.4]]), "nf");

  // the herringbone: every cell belongs to one board, lying along x or along y, trimmed at the walls
  const boards = [];
  for (let j = -3; j < N; j++) for (let i = -3; i < N; i++) {
    const k = (((i - j) % 6) + 6) % 6, along = k === 0;
    if (k !== 0 && k !== 5) continue;
    const x0 = Math.max(0, i), y0 = Math.max(0, j), x1 = Math.min(N, i + (along ? 3 : 1)), y1 = Math.min(N, j + (along ? 1 : 3));
    if (x1 > x0 && y1 > y0) boards.push({ x0: x0 * W, y0: y0 * W, x1: x1 * W, y1: y1 * W, along, d: ((x0 + x1 + y0 + y1) * W) / 2 });
  }
  boards.sort((a, b) => a.d - b.d || a.x0 - b.x0);
  for (const b of boards) { b.el = line(g, "", ""); b.t = tween(b.d < REST ? 1 : 0); b.last = NaN; }
  const on = (b) => b.d < MAX;
  function draw(b, t) {
    if (t === b.last) return;
    b.last = t;
    if (t < 0.02) { b.el.setAttribute("d", ""); return; }
    const s = (1 - t) * 34, z = 0.6 + (1 - t) * 9, dx = b.along ? s : 0, dy = b.along ? 0 : s, q = 0.35;
    b.el.setAttribute("d", pane([[b.x0 + dx + q, b.y0 + dy + q, z], [b.x1 + dx - q, b.y0 + dy + q, z], [b.x1 + dx - q, b.y1 + dy - q, z], [b.x0 + dx + q, b.y1 + dy - q, z]], 0.5));
  }

  // the stack of boards still to lay, crossed in pairs, on the bare floor
  const pile = Array.from({ length: 7 }, (_, k) => {
    const grp = mk("g", {}, g), z = k * (SK + 0.3);
    for (let q = 0; q < 3; q++) if (k % 2) box(grp, 78 + q * 9.4, 78, 87 + q * 9.4 - 0.4, 105.6, z, z + SK, 0.5, 0.5); else box(grp, 78, 78 + q * 9.4, 105.6, 87 + q * 9.4 - 0.4, z, z + SK, 0.5, 0.5);
    return grp;
  });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boards) { draw(b, tval(b.t, now)); if (!tdone(b.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let edge = REST, act = null;
  function aim(p) {
    const now = performance.now();
    let d = REST;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); d = clamp(x + y, MIN, MAX); }
    let n = 0, best = null, bd = Infinity;
    const [px, py] = p ? unproj(C, p[0], p[1], 0) : [44, 46];
    for (const b of boards) {
      const t = on(b) && b.d < d ? 1 : 0;
      if (t) { n++; const r = Math.hypot((b.x0 + b.x1) / 2 - px, (b.y0 + b.y1) / 2 - py); if (r < bd) { bd = r; best = b; } }
      tset(b.t, t, now, (Math.abs(b.d - edge) / W) * stag);
    }
    edge = d;
    if (best !== act) { if (act) act.el.classList.remove("hi"); best.el.classList.add("hi"); best.el.parentNode.insertBefore(best.el, pile[0]); act = best; }
    const left = Math.round(lerp(7, 2, (d - MIN) / (MAX - MIN)));
    pile.forEach((q, k) => q.setAttribute("visibility", k < left ? "visible" : "hidden"));
    read.textContent = p ? n + " boards" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "floorlaying",
  means: "A herringbone floor going down in the corner of a room: boards slide into the pattern as far as the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 35, 60],
  tour: [[200, 229], [200, 180], [251, 242], null],
  mount,
});
