/**
 * Smart city: a block of towers, a street with a bus and lamps, and a web of
 * raised data lines from roof to roof. The pointer picks a node: its building
 * stands up, the lines from it light, then the lines from those, outward hop
 * by hop, and every building reached rises a little. At rest the stepped
 * tower is bright. The slider is how many hops the signal travels.
 *
 * The pattern: which (tweens, staggered by hops from the pick); the hit is on
 * each node's rest place on screen, which never moves.
 */
const {
  Cam, circ, facing, fit, lerp, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 72;
// kind, footprint, height; painted in this order
const T = [
  { k: "step", x: -44, y: -44, w: 34, d: 34, h: 72 }, { k: "drum", x: 4, y: -46, r: 16, h: 58 }, { k: "slab", x: 50, y: -44, w: 26, d: 36, h: 50 },
  { k: "low", x: -50, y: 0, w: 28, d: 22, h: 30 }, { k: "pent", x: 10, y: -2, w: 34, d: 24, h: 26 }, { k: "lamp", x: 52, y: 6, h: 30 },
  { k: "bus", x: 12, y: 27, w: 42, d: 13, h: 15 }, { k: "lamp", x: 8, y: 47, h: 28 }, { k: "slab", x: -32, y: 57, w: 30, d: 20, h: 14 }, { k: "drum", x: 58, y: 56, r: 11, h: 14 },
];
const E = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [2, 5], [4, 6], [3, 8], [6, 7], [5, 9], [7, 8], [6, 9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = Math.round(value), pick = -2;
  const C = Cam(45, 0.5, 1.52);
  fit(C, [[-R, -R, 0], [R, R, -6], [R, -R, 0], [-R, R, 0], [-44, -44, 124]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const set = (s, x0, y0, z0, x1, y1, z1, r = 1.6, b = 1.1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  const drum = (s, x, y, r, z0, z1) => { const at = (q) => circ(q, 40).map((p) => ({ ...p, u: p.u + x, v: p.v + y })); put(s, prism(P, front, at(r), at(r - 1.4), z0, z1)); };
  set(solid(g), -R, -R, -6, R, R, 0, 5, 1.6);
  mk("path", { class: "nf lo", d: seg(P(-R + 1, 14, 0), P(R - 1, 14, 0)) + seg(P(-R + 1, 40, 0), P(R - 1, 40, 0)) }, g);
  mk("path", { class: "nf dash", d: seg(P(-R + 3, 37, 0), P(R - 3, 37, 0)) }, g);

  const items = T.map((t) => {
    const gr = mk("g", {}, g);
    return { ...t, a: solid(gr), b: solid(gr), m: mk("path", { class: "nf lo" }, gr), mast: mk("path", { class: "nf" }, gr), tw: tween(0), last: NaN, at: null };
  });
  const over = mk("g", {}, svg);
  const links = E.map(([a, b]) => ({ a, b, el: mk("path", { class: "nf" }, over), tw: tween(0), on: null }));
  const dots = T.map(() => flatDot(over, C, 2.1, "dot m"));

  function build(t, up) {
    const { x, y, w, d } = t, h = t.h + up;
    let m = "", mast = 8;
    if (t.k === "drum") {
      drum(t.a, x, y, t.r, 0, h);
      for (let z = 8; z < h - 5; z += 8) m += "M" + circ(t.r, 40).filter(front).map((q) => P(x + q.u, y + q.v, z).map((n) => n.toFixed(1)).join(" ")).join("L");
    } else if (t.k === "lamp") {
      set(t.a, x - 3, y - 3, 0, x + 3, y + 3, 2, 1, 0.6);
      set(t.b, x - 2, y - 2, h - 2, x + 2, y + 10, h, 0.8, 0.5);
      mast = 5;
    } else if (t.k === "bus") {
      set(t.a, x - w / 2, y - d / 2, 2.5 + up, x + w / 2, y + d / 2, h, 2.4, 1);
      for (let k = 0; k < 5; k++) m += poly([[k * 7.6 + 2, 7], [k * 7.6 + 8, 7], [k * 7.6 + 8, 12], [k * 7.6 + 2, 12]].map(([u, v]) => P(x - w / 2 + u, y + d / 2, v + up)));
      m += poly([[-4.6, 6.5], [4.6, 6.5], [4.6, 12.5], [-4.6, 12.5]].map(([u, v]) => P(x + w / 2, y + u, v + up)));
      for (const u of [9, 32]) m += poly(circ(2.8, 16).map((q) => P(x - w / 2 + u + q.u, y + d / 2, 2.8 + q.v + up)));
      mast = 6;
    } else {
      const [X0, Y0, X1, Y1] = [x - w / 2, y - d / 2, x + w / 2, y + d / 2], top = t.k === "step" ? h * 0.62 : t.k === "pent" ? h - 9 : h;
      set(t.a, X0, Y0, 0, X1, Y1, top);
      if (top < h) { const q = t.k === "step" ? 6 : 7; set(t.b, X0 + q, Y0 + q, top, X1 - q, Y1 - q, h); }
      if (t.k === "step") for (const u of [8, 17, 26]) m += seg(P(X0 + u, Y1, 5), P(X0 + u, Y1, top - 5)) + seg(P(X1, Y0 + u, 5), P(X1, Y0 + u, top - 5));
      else for (let z = t.k === "low" ? 8 : 6; z < top - 3; z += t.k === "low" ? 10 : 7) m += seg(P(X0 + 4, Y1, z), P(X1 - 4, Y1, z)) + seg(P(X1, Y0 + 4, z), P(X1, Y1 - 4, z));
      if (t.k === "step") mast = 15;
    }
    t.m.setAttribute("d", m);
    const ny = t.k === "lamp" ? y + 4 : y;
    t.mast.setAttribute("d", seg(P(x, ny, h), P(x, ny, h + mast)) + (t.k === "lamp" ? seg(P(x, y, 2), P(x, y, h - 2)) : ""));
    t.at = [x, ny, h + mast];
  }
  function draw(now) {
    let busy = false, dirty = false;
    items.forEach((t, i) => {
      const v = tval(t.tw, now);
      if (v !== t.last) { t.last = v; build(t, v); place(dots[i], P(...t.at)); dirty = true; }
      if (!tdone(t.tw, now)) busy = true;
    });
    for (const l of links) {
      const on = tval(l.tw, now) > 0.2;
      if (on !== l.on) { l.on = on; l.el.classList.toggle("hi", on); }
      if (!tdone(l.tw, now)) busy = true;
      if (!dirty) continue;
      const A = items[l.a].at, Z = items[l.b].at, bow = 5 + Math.hypot(A[0] - Z[0], A[1] - Z[1]) * 0.2;
      l.el.setAttribute("d", "M" + Array.from({ length: 17 }, (_, i) => { const u = i / 16; return P(lerp(A[0], Z[0], u), lerp(A[1], Z[1], u), lerp(A[2], Z[2], u) + bow * 4 * u * (1 - u)).map((n) => n.toFixed(2)).join(" "); }).join("L"));
    }
    return busy;
  }
  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  function choose(n, force) {
    if (n === pick && !force) return;
    pick = n;
    const now = performance.now(), hop = T.map(() => 99);
    if (n >= 0) { hop[n] = 0; for (let r = 1; r <= reach; r++) for (const [a, b] of E) { if (hop[a] === r - 1 && hop[b] > r) hop[b] = r; else if (hop[b] === r - 1 && hop[a] > r) hop[a] = r; } }
    items.forEach((t, i) => {
      const q = t.k === "lamp" || t.k === "bus" ? 0.3 : 1;
      tset(t.tw, hop[i] > reach ? 0 : [20, 13, 8, 4][hop[i]] * q, now, n < 0 ? 0 : hop[i] * 60);
      const hi = i === (n < 0 ? 0 : n);
      for (const s of [t.a, t.b]) s.sil.classList.toggle("hi", hi);
      dots[i].setAttribute("class", hi || hop[i] <= reach ? "dot" : "dot m");
    });
    for (const l of links) { const h = Math.min(hop[l.a], hop[l.b]); tset(l.tw, h < reach ? 1 : 0, now, h < reach ? h * 60 : 0); }
    read.textContent = n < 0 ? "rest" : hop.filter((h) => h <= reach).length + " nodes";
    B.wake();
  }
  draw(performance.now());
  const HIT = items.map((t) => P(t.x, t.y, t.h * 0.6));
  bag.add(pointer(stage, {
    move: ([x, y]) => { let b = -1, m = 60; HIT.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; b = i; } }); choose(b); },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  choose(-1);
  return { set: (v) => { const r = Math.round(v); if (r !== reach) { reach = r; choose(pick, true); } }, destroy: bag.dispose };
}

hairline({
  name: "smartcity",
  means: "A smart city block: pick a building, lamp or bus and its data lines light outward, hop by hop, lifting what they reach.",
  rules: [1, 2, 4, 8],
  range: [1, 2, 3],
  tour: [[213, 208], [270, 190], [128, 230], null],
  mount,
});
