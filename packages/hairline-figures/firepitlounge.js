/**
 * Fire pit lounge: a round deck with a sunken ring of cushioned seats let into
 * it, a fire bowl on the floor of the pit and a planter of grasses either
 * side. The nearer the pointer comes to the fire, the deeper the seat ring
 * steps down and the higher the flame burns. At rest the pit is shallow and a
 * small flame is lit, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous input on one spring; the hit is on the deck's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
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
const RD = 64, RO = 50, RS = 35, SH = 9, DB = 22, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, W3, line, rod, at, cyl } = kit(svg, 1.98, [[-RD, -RD, 0], [RD, RD, -DB], [RD, -RD, -DB], [-RD, RD, -DB], [0, 0, 44], [-40, 40, 26], [40, -40, 26]], 160);
  const ring = (r, z, n = 72) => ringAt(P, at(0, 0, r, n), z);
  const pre = mk("g", {}, g), pit = mk("g", {}, g), post = mk("g", {}, g);

  // the deck: its drum, then (after the pit) its top with the hole cut in it
  const body = solid(pre);
  put(body, prism(P, facing(C), at(0, 0, RD, 72), null, -DB, 0));
  line(post, poly(ring(RD, 0)) + poly(ring(RO, 0).reverse()), "fo");
  line(post, poly(ring(RO, 0)), "nf");
  line(post, poly(ring(RD - 2, 0)), "nf lo");
  let boards = "";
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; boards += rod([[Math.cos(a) * (RO + 1), Math.sin(a) * (RO + 1), 0], [Math.cos(a) * (RD - 3), Math.sin(a) * (RD - 3), 0]]); }
  line(post, boards);
  for (const [x, y] of [[-40, 40], [40, -40]]) {
    cyl(post, x, y, 6.4, 0, 12, 1);
    let blades = "";
    for (let k = 0; k < 9; k++) { const a = -0.9 + k * 0.22; blades += rod([[x + Math.sin(a) * 2, y - Math.sin(a) * 2, 12], [x + Math.sin(a) * 9, y - Math.sin(a) * 9, 24 - Math.abs(a) * 6]]); }
    line(post, blades, "nf");
  }

  // the pit, redrawn as it steps: wall, floor, seats with their seams and cushions, bowl, flame
  const wall = line(pit, "", ""), floor = line(pit, "", ""), seat = line(pit, "", ""), seams = line(pit, ""), cush = line(pit, "", "");
  const bowl = solid(pit), logs = line(pit, "", "nf"), flame = line(pit, "", "sil"), core = line(pit, "", "nf lo");
  flame.classList.add("hi");
  function draw(t) {
    const d1 = lerp(5, 14, t), d2 = d1 + SH, fh = lerp(9, 32, t);
    wall.setAttribute("d", poly(ring(RO, 0)));
    floor.setAttribute("d", poly(ring(RS, -d2)));
    seat.setAttribute("d", poly(ring(RO, -d1)) + poly(ring(RS, -d1).reverse()));
    let sm = "", cu = "";
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + 0.3; sm += rod([[Math.cos(a) * RS, Math.sin(a) * RS, -d1], [Math.cos(a) * RO, Math.sin(a) * RO, -d1]]); }
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (0.82 + k * 0.17), x = Math.cos(a) * (RO - 3.4), y = Math.sin(a) * (RO - 3.4);
      cu += poly(hull(ringAt(P, at(x, y, 3, 14), -d1 + 1).concat(ringAt(P, at(x, y, 2.4, 14), -d1 + 9))));
    }
    seams.setAttribute("d", sm);
    cush.setAttribute("d", cu);
    put(bowl, { sil: poly(hull(ring(5, -d2, 32).concat(ring(11, -d2 + 6, 40), ring(13, -d2 + 9, 40)))), crease: poly(ring(11.4, -d2 + 9, 40)) });
    const zb = -d2 + 8;
    logs.setAttribute("d", rod([[-8, -3, zb], [8, 3, zb + 2]]) + rod([[-6, 6, zb + 1], [6, -6, zb + 1]]));
    const b = P(0, 0, zb), w = lerp(6, 11, t) * 1.98, h = fh * 1.98 * 0.866;
    const shape = (s, dx) => [[b[0] - w * s + dx, b[1]], [b[0] - w * 0.8 * s + dx, b[1] - h * 0.45 * s], [b[0] - w * 0.15 * s + dx, b[1] - h * s], [b[0] + w * 0.35 * s + dx, b[1] - h * 0.62 * s], [b[0] + w * 0.6 * s + dx, b[1] - h * 0.75 * s], [b[0] + w * s + dx, b[1]]];
    flame.setAttribute("d", poly(fillet(shape(1, 0), [2, 6, 3, 4, 2, 2], 4)));
    core.setAttribute("d", poly(fillet(shape(0.5, w * 0.08), [1, 3, 2, 2, 1, 1], 4)));
  }
  const sp = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (sp.x !== last) draw((last = clamp(sp.x, 0, 1.04))); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); sp.t = clamp(1.15 - Math.hypot(x, y) / 58, 0.08, 1); } else sp.t = REST;
    read.textContent = p ? Math.round(lerp(5, 14, sp.t) * 5 + SH * 5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "firepitlounge",
  means: "A sunken lounge round a fire bowl: the nearer the pointer to the fire, the deeper the seats step down and the higher it burns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 158], [284, 183], [150, 165], null],
  mount,
});
