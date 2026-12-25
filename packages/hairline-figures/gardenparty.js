/**
 * Garden party: a small marquee with a peaked top, a scalloped valance and a
 * pennant, a drinks table standing inside, bunting run out to two poles, and
 * croquet and a bean-bag board on the lawn. The pointer picks a canvas side:
 * it rolls up to the eave and the ones beside it follow by distance. At rest
 * the sides hang at uneven heights, one bright. The slider is the stagger.
 *
 * The pattern: one of many, spread by distance (cloches).
 */
const {
  rrect, Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings,
  ringAt, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const A = 12, B2 = 78, E = 53, TOP = 82; // the tent's square, its eave and its peak
const REST = [0, 0.12, 1, 0.9, 0.35, 0.05]; // left to right across the two near faces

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
  const C = Cam(45, 0.5, 1.76);
  fit(C, [[0, 0, 0], [118, 0, 0], [0, 118, 0], [118, 118, 0], [45, 45, TOP + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls) => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (to, x, y, r, z0, z1, b = 1) => { const s = solid(to); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const ball = ([x, y], r, n = 24) => poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
  const items = [], M = (A + B2) / 2, W = (B2 - A) / 3;
  put(solid(g), prism(P, front, rrect(0, 0, 118, 118, 24, 14), rrect(2, 2, 116, 116, 22, 14), 0, 4));

  // inside: the far canvas, the far posts, the drinks table
  path(g, poly([P(A, B2, 4), P(A, A, 4), P(B2, A, 4), P(B2, A, E - 14), P(A, A, E - 14), P(A, B2, E - 14)]), "lo");
  path(g, [1, 2].map((k) => seg(P(A + k * W, A, 4), P(A + k * W, A, E - 14)) + seg(P(A, A + k * W, 4), P(A, A + k * W, E - 14))).join("") + seg(P(A, A, 4), P(A, A, E - 14)), "nf lo");
  box(g, 34, 34, 70, 70, 4, 18, 3, 1.4);
  path(g, open(Array.from({ length: 41 }, (_, i) => P(35 + (i / 40) * 34, 70, 15 - 3.4 * Math.abs(Math.sin((i / 40) * 4 * Math.PI))))) + open(Array.from({ length: 41 }, (_, i) => P(70, 69 - (i / 40) * 34, 15 - 3.4 * Math.abs(Math.sin((i / 40) * 4 * Math.PI))))), "nf lo");
  const bottle = (x, y) => { cyl(g, x, y, 2.6, 18, 27, 0.8); cyl(g, x, y, 1.1, 27, 33, 0.4); };
  const glass = (x, y) => { path(g, seg(P(x, y, 18), P(x, y, 22)), "nf"); path(g, poly(hull([...ringAt(P, disc(x, y, 1, 14), 22), ...ringAt(P, disc(x, y, 2.6, 18), 27)])), ""); };
  bottle(39, 55); bottle(46, 54); bottle(54, 45);
  path(g, poly(hull([...ringAt(P, disc(61, 61, 3, 24), 18), ...ringAt(P, disc(61, 61, 7, 36), 25)])), "sil");
  path(g, poly(ringAt(P, disc(61, 61, 5.8, 36), 25)), "nf lo");
  glass(39, 66); glass(52, 66); glass(66, 39); glass(66, 52);

  // the near posts, then the six sides: cloth down to its roll
  for (const [x, y] of [[A, B2], [B2, A], [B2, B2]]) cyl(g, x, y, 1.4, 4, E, 0.5);
  for (let k = 0; k < 6; k++) {
    const left = k < 3, j = left ? k : 5 - k, a0 = A + j * W + 1, a1 = A + (j + 1) * W - 1, at = left ? (a, z, o = 0) => P(a, B2 + o, z) : (a, z, o = 0) => P(B2 + o, a, z);
    const h = mk("g", {}, g), sil = path(h, "", "sil"), fold = path(h, "", "nf lo"), roll = path(h, "", "sil");
    items.push({ k, c: at((a0 + a1) / 2, 28), r: 18, rest: REST[k], hl: [sil, roll], draw: (v) => {
      const z = lerp(5.5, E - 6.5, v), r = 1.4 + 1.7 * v, rim = [];
      sil.setAttribute("d", poly([at(a0, E), at(a1, E), at(a1, z), at(a0, z)]));
      fold.setAttribute("d", v > 0.93 ? "" : [0.14, 0.28, 0.43, 0.57, 0.72, 0.86].map((f) => seg(at(lerp(a0, a1, f), E), at(lerp(a0, a1, f), z + r))).join(""));
      for (const a of [a0 - 0.4, a1 + 0.4]) for (let i = 0; i < 16; i++) { const t = (i / 8) * Math.PI; rim.push(at(a, z + r * Math.sin(t), r * Math.cos(t))); }
      roll.setAttribute("d", poly(hull(rim)));
    } });
  }

  // the top: a sagging peak over a scalloped valance, and its pennant
  const e0 = A - 3, e1 = B2 + 3, sag = (x, y) => Array.from({ length: 15 }, (_, i) => { const t = i / 14; return P(lerp(x, M, t), lerp(y, M, t), E + 2 + (TOP - E - 2) * Math.pow(t, 1.55)); });
  const L = sag(e0, e1), R = sag(e1, e0), N = sag(e1, e1), far = sag(e0, e0);
  const val = (f) => { const p = []; for (let i = 0; i <= 72; i++) p.push(f(lerp(e0, e1, i / 72), E - 1.5 - 3 * Math.abs(Math.sin((i / 72) * 8 * Math.PI)))); return p; };
  path(g, poly([L[0], ...far.slice(0, 12), R[0], P(M, M, TOP)]), "fo");
  path(g, poly([...L, ...R.slice().reverse(), N[0]]), "sil");
  path(g, open(N), "nf");
  path(g, [0.33, 0.67].map((f) => [0, 1].map((s) => open(Array.from({ length: 13 }, (_, i) => { const t = i / 14, w = lerp(e0, e1, f), x = s ? e1 : w, y = s ? w : e1; return P(lerp(x, M, t), lerp(y, M, t), E + 2 + (TOP - E - 2) * Math.pow(t, 1.55)); }))).join("")).join(""), "nf lo");
  path(g, poly([P(e0, e1, E + 2), ...val((a, z) => P(a, e1, z)), P(e1, e1, E + 2)]), "sil");
  path(g, poly([P(e1, e0, E + 2), ...val((a, z) => P(e1, a, z)), P(e1, e1, E + 2)]), "sil");
  const tip = P(M, M, TOP + 13), foot = P(M, M, TOP - 1);
  path(g, seg(foot, tip), "nf sil");
  path(g, poly(fillet([tip, [tip[0] + 17, tip[1] + 5], [tip[0], tip[1] + 10]], [0.6, 1, 0.6])), "");

  // bunting, from the eave's corners to a pole at each side of the lawn
  for (const [x, y, ex, ey] of [[14, 106, e0, e1], [106, 14, e1, e0]]) {
    cyl(g, x, y, 1.2, 4, 46, 0.5);
    path(g, ball(P(x, y, 47), 2.2), "");
    const [a, b] = [P(ex, ey, E), P(x, y, 44)], on = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + 9 * 4 * t * (1 - t)];
    path(g, open(Array.from({ length: 17 }, (_, i) => on(i / 16))), "nf");
    path(g, [0.14, 0.4, 0.66].map((t) => { const p = on(t), q = on(t + 0.2); return poly(fillet([p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 9]], [0.4, 0.4, 0.8])); }).join(""), "");
  }

  // croquet: three hoops and two balls; a bean-bag board propped at the other side
  const hoop = (x, y) => path(g, open([P(x - 4, y, 4), ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return P(x + 4 * Math.cos(a), y, 11 + 3 * Math.sin(a)); }), P(x + 4, y, 4)]), "nf sil");
  hoop(34, 98); hoop(56, 103); hoop(80, 98);
  path(g, ball(P(45, 104, 6.4), 4), ""); path(g, ball(P(70, 106, 6.4), 4), "");
  const bx = (x, y) => P(x, y, 4 + (106 - x) * 0.55), bd = [[90, 46], [106, 46], [106, 68], [90, 68]];
  path(g, poly(fillet(hull([...bd.map(([x, y]) => bx(x, y)), P(90, 68, 4), P(106, 68, 4)]), Array(8).fill(1.2))), "sil");
  path(g, seg(bx(90, 68), bx(106, 68)), "nf lo");
  path(g, poly(disc(96, 57, 3.2, 24).map((q) => bx(q.u, q.v))), "");
  path(g, poly(fillet([P(94, 84, 5), P(100, 84, 5), P(100, 90, 5), P(94, 90, 5)], [2, 2, 2, 2])), "");

  const set = answering({ stage, read, bag, items, fav: 2, say: (it) => it.k + 1 + " · 100%" }, value);
  bag.add(() => svg.replaceChildren());
  return { set, destroy: bag.dispose };
}

hairline({
  name: "gardenparty",
  means: "A marquee on a lawn with drinks inside and croquet outside: the canvas side under the pointer rolls up, the rest follow by distance.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[132, 155], [185, 182], [268, 155], null],
  mount,
});
