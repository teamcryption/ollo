/**
 * New Year countdown: a clock tower standing over a block of city roofs, and
 * rockets bursting above them. The pointer picks a burst: it opens to its full
 * width, the bursts round it open by distance, and the tower's hand jumps to
 * the second it went up at. At rest the bursts hang half open, one bright.
 * The slider is the stagger.
 *
 * The pattern: one of many, spread by distance (cloches).
 */
const {
  r2, Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings,
  ringAt, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const M = 52, W = 10; // the tower's middle and its half width
// where a rocket left, how high it burst, its full radius in px, its rest share, the second it marks
const BURSTS = [[6, 92, 78, 54, 0.32, 5], [8, 44, 98, 44, 0.2, 3], [46, 6, 103, 50, 0.7, 2], [94, 4, 80, 54, 0.4, 1]];

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const NR = 170, FAR = 12; // px: the falloff's reach, and how far off a part still counts as touched

// every part that answers: c, its rest centre on screen; rest, its rest share; draw(0..1); hl, its bright paths
function answering({ stage, read, bag, items, fav, say, then }, value) {
  let stag = value, act = -2;
  for (const it of items) { it.tw = tween(it.rest); it.last = NaN; }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) {
      const v = tval(it.tw, now);
      if (v !== it.last) { it.last = v; it.draw(v); }
      if (!tdone(it.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  const gap = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]);
  function go(a) {
    if (a === act) return;
    const from = items[a >= 0 ? a : Math.max(act, 0)], now = performance.now();
    act = a;
    items.forEach((it, k) => {
      const d = gap(it, from), f = clamp(1 - d / NR, 0, 1);
      tset(it.tw, a < 0 ? it.rest : k === a ? 1 : f * f * 0.8, now, (d / 40) * stag);
      for (const el of it.hl) el.classList.toggle("hi", k === (a < 0 ? fav : a));
    });
    read.textContent = a < 0 ? "rest" : say(items[a], a);
    if (then) then(items[a]);
    B.wake();
  }
  go(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      let best = -1, bd = FAR;
      items.forEach((it, k) => { const d = Math.hypot(p[0] - it.c[0], p[1] - it.c[1]) - it.r; if (d < bd) { bd = d; best = k; } });
      go(best);
    },
    leave: () => go(-1),
  }));
  return (v) => { stag = v; };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[0, 0, 0], [108, 0, 0], [0, 108, 0], [108, 108, 0], [M, M, 136]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls) => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (to, x, y, r, z0, z1, b = 1) => { const s = solid(to); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const ball = ([x, y], r, n = 24) => poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
  const items = [], qx = (c, a, b, z, h) => poly([P(c, a, z), P(c, b, z), P(c, b, z + h), P(c, a, z + h)]), qy = (c, a, b, z, h) => poly([P(a, c, z), P(b, c, z), P(b, c, z + h), P(a, c, z + h)]);
  box(g, 0, 0, 108, 108, 0, 4, 12, 2);

  // the bursts, behind every roof: twelve rays, each with its spark
  for (const [x, y, z, R, rest, sec] of BURSTS) {
    const b = mk("g", {}, g), [cx, cy] = P(x, y, z);
    path(b, seg(P(x, y, 4), [cx, cy]), "nf lo dash");
    const halo = path(b, "", "nf lo"), tails = path(b, "", "nf"), rays = path(b, "", "nf sil"), dots = Array.from({ length: 12 }, () => mk("circle", { r: 1.9, class: "dot m" }, b));
    items.push({ c: [cx, cy], r: 24, rest, sec, hl: [rays], draw: (v) => {
      const r = R * (0.26 + 0.74 * v), d = [], e = [], w = [];
      dots.forEach((dot, i) => {
        const a = ((i + 0.5) / 12) * 2 * Math.PI, k = i % 2 ? 0.74 : 1, c = Math.cos(a), s = Math.sin(a), at = (f) => [cx + c * r * f, cy + s * r * f];
        d.push(seg(at(0.3 * k), at(0.82 * k)));
        const a2 = a + Math.PI / 12, q = r * 0.5;
        e.push(seg([cx + Math.cos(a2) * q, cy + Math.sin(a2) * q], [cx + Math.cos(a2) * q * 1.35, cy + Math.sin(a2) * q * 1.35]));
        // a spark falls as its burst opens, and draws its tail
        const [tx, ty] = at(k), px = tx + c * 5 * v, py = ty + 15 * v * v * k;
        w.push(`M${r2(tx - c * r * 0.12)} ${r2(ty - s * r * 0.12)}Q${r2(tx + c * 4 * v)} ${r2(ty)} ${r2(px)} ${r2(py)}`);
        dot.setAttribute("cx", px); dot.setAttribute("cy", py);
      });
      rays.setAttribute("d", d.join("")); tails.setAttribute("d", w.join("")); halo.setAttribute("d", e.join(""));
    } });
  }

  // a house: walls and roof in one hull, then its eaves, its ridge and its windows
  const house = (x0, y0, x1, y1, e, kind, t = e + 13) => {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, walls = [];
    for (const z of [4, e]) for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) walls.push(P(x, y, z));
    const top = kind === "x" ? [P(x0, my, t), P(x1, my, t)] : kind === "y" ? [P(mx, y0, t), P(mx, y1, t)] : kind === "hip" ? [P(mx, my, t)] : [];
    if (top.length) {
      const h = hull(walls.concat(top));
      path(g, poly(fillet(h, h.map(() => 1.4))), "sil");
      const E = [P(x0, y1, e), P(x1, y1, e), P(x1, y0, e)];
      path(g, kind === "x" ? open([E[0], E[1], top[1]]) : kind === "y" ? open([E[2], E[1], top[1]]) : open(E) + seg(E[1], top[0]), "nf");
      const inX = (f, k) => P(...(kind === "y" ? [lerp(x1, mx, f), lerp(y0, y1, k)] : [lerp(x0, x1, k), lerp(y1, my, f)]), lerp(e, t, f));
      if (kind !== "hip") path(g, [0.5].map((f) => seg(inX(f, 0.04), inX(f, 0.96))).join(""), "nf lo");
    } else {
      box(g, x0, y0, x1, y1, 4, e, 1.2, 1.4);
      cyl(g, mx, my, 5, e + 3, e + 12);
      path(g, poly(hull([...ringAt(P, disc(mx, my, 6, 24), e + 12), P(mx, my, e + 18)])), "");
    }
    const wn = [];
    for (let z = 9; z + 6 < e; z += 10) for (const k of [0.16, 0.6]) wn.push(qx(x1, lerp(y0, y1, k), lerp(y0, y1, k + 0.24), z, 5.5), qy(y1, lerp(x0, x1, k), lerp(x0, x1, k + 0.24), z, 5.5));
    path(g, wn.join(""), "nf lo");
  };
  house(8, 8, 32, 32, 40, "hip", 52);
  house(38, 6, 60, 28, 37, "y");
  house(6, 38, 28, 60, 34, "x");
  house(76, 6, 102, 30, 25, "flat");
  house(6, 76, 30, 102, 27, "y");

  // the tower: plinth, shaft, clock stage, belfry, spire
  box(g, M - 14, M - 14, M + 14, M + 14, 4, 12, 1.4, 1.2);
  box(g, M - W, M - W, M + W, M + W, 12, 56, 1.2, 1);
  path(g, [18, 36].map((z) => qx(M + W, M - 2, M + 2, z, 9) + qy(M + W, M - 2, M + 2, z, 9)).join(""), "nf lo");
  box(g, M - 14, M - 14, M + 14, M + 14, 54, 57.5, 1.2, 1);
  box(g, M - 12.5, M - 12.5, M + 12.5, M + 12.5, 57.5, 82, 1.2, 1);
  const F = M + 12.5, Z = 69.5, onX = (r, a) => P(F, M - r * Math.sin(a), Z + r * Math.cos(a)), onY = (r, a) => P(M + r * Math.sin(a), F, Z + r * Math.cos(a));
  const ring = (at, r) => poly(Array.from({ length: 40 }, (_, i) => at(r, (i / 40) * 2 * Math.PI)));
  const ticks = [];
  for (let i = 0; i < 12; i++) for (const at of [onX, onY]) ticks.push(seg(at(7.6, (i / 6) * Math.PI), at(9, (i / 6) * Math.PI)));
  path(g, ring(onX, 10.4) + ring(onY, 10.4), "");
  path(g, ticks.join(""), "nf lo");
  path(g, seg(onX(0, 0), onX(5, 0)) + seg(onY(0, 0), onY(5, 0)), "nf sil");
  const hand = path(g, "", "nf sil");
  box(g, M - 14, M - 14, M + 14, M + 14, 82, 85, 1.2, 1);
  box(g, M - 8, M - 8, M + 8, M + 8, 85, 97, 1, 0.8);
  path(g, [-3, 3].map((k) => qx(M + 8, M + k - 1.8, M + k + 1.8, 86.5, 8) + qy(M + 8, M + k - 1.8, M + k + 1.8, 86.5, 8)).join(""), "nf lo");
  const sp = hull([...ringAt(P, rings(M - 10, M - 10, M + 10, M + 10, 1, 0.5)[0], 97), P(M, M, 123)]);
  path(g, poly(sp), "sil");
  path(g, seg(P(M + 9.7, M + 9.7, 97), P(M, M, 123)), "nf lo");
  path(g, ball(P(M, M, 124), 2.6), "");

  house(78, 38, 102, 64, 30, "x");
  house(38, 78, 64, 102, 24, "y");
  house(74, 74, 102, 102, 17, "hip", 29);

  // the clock's hand is one more part: it swings back the seconds still to go
  const s0 = 8, tw = tween(s0);
  let last = NaN;
  const H = register(stage, (_dt, now) => {
    const v = tval(tw, now), a = (-v / 12) * 2 * Math.PI;
    if (v !== last) { last = v; hand.setAttribute("d", seg(onX(0, 0), onX(7.4, a)) + seg(onY(0, 0), onY(7.4, a))); }
    return !tdone(tw, now);
  });
  bag.add(H.unregister);
  const say = (it) => it.sec + " s";
  const set = answering({ stage, read, bag, items, fav: 2, say, then: (it) => { tset(tw, it ? it.sec : s0, performance.now(), 0); H.wake(); } }, value);
  bag.add(() => svg.replaceChildren());
  return { set, destroy: bag.dispose };
}

hairline({
  name: "newyearcountdown",
  means: "A clock tower over city roofs at midnight: the firework under the pointer bursts wide, its neighbours open less, and the hand counts down.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[97, 118], [248, 56], [308, 118], null],
  mount,
});
