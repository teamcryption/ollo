/**
 * Neural network: three panels standing on a slab, six node balls on the
 * first, four on the next, two on the last, every node linked to all of the
 * next panel's. The pointer picks a node: it and its links go bright, the
 * nodes it reaches light up, and the panels slide apart, the nearest to it
 * first. At rest the panels stand close together, one output node bright. The
 * slider is how far apart they go.
 *
 * The pattern: one of many; the hit is on the nodes of the spread pose, which
 * is fixed.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, proj, prism, rings, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.55, T = 3, W = 17, H = 54, R = 4, SHUT = 31, WIDE = 42;
const LAYERS = [
  [[8, 44], [-8, 44], [8, 28], [-8, 28], [8, 12], [-8, 12]],
  [[8, 38], [-8, 38], [8, 17], [-8, 17]],
  [[0, 38], [0, 17]],
];
const FAV = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-52, -23, -5], [56, -23, -5], [56, 23, -5], [-52, 23, -5], [-45, -W, H], [-45, W, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg), O = P(0, 0, 0);
  const [sr, si] = rings(-52, -23, 56, 23, 8, 1.6);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  const ball = ([x, y], r) => circ(r * S, 32).map((q) => [x + q.u, y + q.v]);
  const on = (x, pts) => pts.map(([y, z]) => P(x, y, z));

  // far to near: a panel with its nodes, then the links that leave it, then the next panel
  const nodes = [], links = [];
  const panels = LAYERS.map((list, l) => {
    const grp = mk("g", {}, g);
    const plate = fillet([[W, 0], [-W, 0], [-W, H], [W, H]], [2, 2, 5, 5], 6);
    mk("path", { class: "sil", d: poly(hull(on(0, plate).concat(on(T, plate)))) }, grp);
    mk("path", { class: "nf lo", d: open(on(T, [...fillet([[W, 0], [-W + 0.1, 0], [-W + 0.1, H], [W, H]], [2, 2, 5, 5], 6).slice(8, -3)])) }, grp);
    for (const [y, z] of list) {
      const c = P(T + R * 0.6, y, z);
      nodes.push({ id: nodes.length, l, y, z, el: mk("path", { class: "sil", d: poly(ball(c, R)) }, grp), core: mk("path", { class: "dot off", d: poly(ball(c, 1.5)) }, grp) });
    }
    const wires = mk("g", {}, g);
    return { l, grp, wires, x: tween((l - 1) * SHUT), last: NaN };
  });
  for (const a of nodes) for (const b of nodes) if (b.l === a.l + 1) links.push({ a, b, el: mk("path", { class: "nf lo" }, panels[a.l].wires) });

  const B = register(stage, (_dt, now) => {
    let m = false, moved = false;
    for (const p of panels) {
      const x = tval(p.x, now);
      if (x !== p.last) { p.last = x; moved = true; const q = P(x, 0, 0); p.grp.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); }
      if (!tdone(p.x, now)) m = true;
    }
    if (moved) for (const k of links) k.el.setAttribute("d", seg(P(panels[k.a.l].last + T + R * 1.6, k.a.y, k.a.z), P(panels[k.b.l].last, k.b.y, k.b.z)));
    return m;
  });
  bag.add(B.unregister);

  // the hit: the nodes where the spread pose puts them, whatever the panels are doing
  const spots = nodes.map((n) => P((n.l - 1) * WIDE + T, n.y, n.z));
  function hit([sx, sy]) {
    let best = -1, bd = 46;
    spots.forEach(([x, y], k) => { const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function spread(from) {
    const now = performance.now(), gap = act < 0 ? SHUT : SHUT + (WIDE - SHUT) * reach;
    panels.forEach((p) => tset(p.x, (p.l - 1) * gap, now, Math.abs(p.l - from) * 60));
  }
  function setActive(a) {
    if (a === act) return;
    const from = nodes[a >= 0 ? a : act >= 0 ? act : FAV].l;
    act = a;
    spread(from);
    const lit = new Set();
    for (const k of links) {
      const hot = a >= 0 && (k.a.id === a || k.b.id === a);
      k.el.setAttribute("class", hot ? "nf hi" : "nf lo");
      if (hot) { lit.add(k.a.id); lit.add(k.b.id); k.el.parentNode.append(k.el); }
    }
    const key = a < 0 ? FAV : a;
    for (const n of nodes) {
      n.el.classList.toggle("hi", n.id === key);
      n.core.setAttribute("class", n.id === key ? "dot" : lit.has(n.id) ? "dot m" : "dot off");
    }
    read.textContent = a < 0 ? "rest" : "node " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; spread(1); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "neuralnet",
  means: "Three panels of linked nodes: the node under the pointer lights its links, and the panels slide apart.",
  rules: [1, 2, 4, 6],
  range: [0.5, 1, 1.1],
  tour: [[110, 86], [187, 138], [278, 215], null],
  mount,
});
