/**
 * Chat support: a phone leaning on a desk stand with a conversation on its
 * screen, four thick speech bubbles that hang over its left and right edges
 * in turn. The pointer picks a message: its bubble pops far out of the
 * screen, the ones before it stand out behind it, staggered from it, and the
 * ones after it wait flat. At rest the bubbles stand at uneven depths, the
 * newest, three dots still typing, bright. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is read on the screen's own
 * plane, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 56, H = 104, A = 0.24, CA = Math.cos(A), SA = Math.sin(A), OUT = 30, REST = [5, 9, 4, 13], FAV = 3;
// each bubble, oldest first: its left, right, foot and top on the screen, and which side its tail is on
const BUB = [[-12, 36, 79, 95, 0], [16, 68, 58, 73, 1], [-12, 42, 35, 52, 0], [26, 68, 13, 29, 1]];

/** The outline round two overlapping convex shapes, seen from a point inside the first. */
function round(p, q, [cx, cy]) {
  const far = (pts, a) => {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = 0;
    pts.forEach((s, i) => {
      const e = pts[(i + 1) % pts.length], x = s[0] - cx, y = s[1] - cy, ex = e[0] - s[0], ey = e[1] - s[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) return;
      const t = (x * ey - y * ex) / den, u = (x * dy - y * dx) / den;
      if (u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
    });
    return best;
  };
  const as = p.concat(q).flatMap((s) => { const a = Math.atan2(s[1] - cy, s[0] - cx); return [a - 0.002, a, a + 0.002]; }).sort((a, b) => a - b);
  return as.map((a) => { const t = Math.max(far(p, a), far(q, a)); return [cx + t * Math.cos(a), cy + t * Math.sin(a)]; });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.14);
  const at = (u, v, w) => [w * CA - v * SA, W - u, 8 + v * CA + w * SA];
  fit(C, [[-34, -8, 0], [36, -8, 0], [-34, W + 8, 0], [36, W + 8, 0], at(0, H, 0), at(W, H, -5), at(-12, 70, OUT)], 200, 166);
  const P = proj(C), front = facing(C), F = (u, v, w) => P(...at(u, v, w));
  const on = (ring, w) => ring.map((q) => F(q.u, q.v, w));
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r) => { const [o, i] = rings(x0, y0, x1, y1, r, 1.1); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the stand: a wide foot and the back rest, the phone on it, then the lip that holds it
  box(-34, -8, 36, W + 8, 0, 6, 8);
  const rest = rrect(10, -2, W - 10, 62, 4, 5);
  mk("path", { class: "sil", d: poly(hull(on(rest, -6).concat(on(rest, -11)))) }, g);
  const body = rrect(0, 0, W, H, 8, 8);
  mk("path", { class: "sil", d: poly(hull(on(body, 0).concat(on(body, -5.5)))) }, g);
  mk("path", { class: "nf lo", d: poly(on(rrect(2.6, 2.6, W - 2.6, H - 2.6, 6, 7), 0)) + poly(on(rrect(21, H - 6.6, 35, H - 4, 1.3, 4), 0)) }, g);
  box(2, 6, 8, W - 6, 6, 13, 2);

  // the bubbles, foot to top: one that stands out is only hidden by those above it
  const bubbles = BUB.map(([u0, u1, v0, v1, right], k) => ({ k, u0, u1, v0, v1, right, d: tween(REST[k]), last: NaN }));
  for (const b of bubbles.slice().reverse()) {
    b.s = solid(g);
    b.ring = rrect(b.u0, b.v0, b.u1, b.v1, 6, 7);
    const e = b.right ? b.u1 : b.u0, s = b.right ? -1 : 1;
    b.tail = fillet([[e + s * 5, b.v0 + 5], [e + s * 15, b.v0 + 3], [e + s * 1, b.v0 - 6]], [0.5, 0.5, 1.4], 4).map(([u, v]) => ({ u, v }));
    b.ringIn = rrect(b.u0 + 1.4, b.v0 + 1.4, b.u1 - 1.4, b.v1 - 1.4, 4.8, 7);
    b.tailIn = fillet([[e + s * 5, b.v0 + 6], [e + s * 12.5, b.v0 + 4], [e + s * 2.8, b.v0 - 2.6]], [0.5, 0.5, 1], 4).map(([u, v]) => ({ u, v }));
    b.mark = mk("path", { class: "nf" }, b.s.g);
    b.dots = b.k === FAV ? [0, 1, 2].map(() => mk("circle", { class: "dot m", r: 2.6 }, b.s.g)) : [];
  }
  function draw(b, w) {
    if (w === b.last) return;
    b.last = w;
    const um = (b.u0 + b.u1) / 2, vm = (b.v0 + b.v1) / 2, f = on(b.ring, w), t = on(b.tail, w);
    const edge = round(hull(f.concat(on(b.ring, 0))), hull(t.concat(on(b.tail, 0))), F(um, vm, w / 2));
    put(b.s, { sil: poly(edge), crease: poly(round(hull(on(b.ringIn, w)), hull(on(b.tailIn, w)), F(um, vm, w))) });
    if (b.dots.length) b.dots.forEach((el, i) => place(el, F(um + (i - 1) * 9, vm, w)));
    else b.mark.setAttribute("d", seg(F(b.u0 + 8, vm + 2.6, w), F(b.u1 - 8, vm + 2.6, w)) + seg(F(b.u0 + 8, vm - 2.6, w), F(b.u1 - 16 - b.k * 4, vm - 2.6, w)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bubbles) { draw(b, tval(b.d, now)); if (!tdone(b.d, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The message at the pointer, read on the screen's plane. */
  const o = F(0, 0, 4), eu = F(1, 0, 4), ev = F(0, 1, 4);
  const a = eu[0] - o[0], b = ev[0] - o[0], c = eu[1] - o[1], d = ev[1] - o[1], det = a * d - b * c;
  function hit([sx, sy]) {
    const x = sx - o[0], y = sy - o[1], u = (x * d - b * y) / det, v = (a * y - c * x) / det;
    if (u < -18 || u > W + 18 || v < 0 || v > H + 6) return -1;
    return v > 76 ? 0 : v > 55 ? 1 : v > 31 ? 2 : 3;
  }

  let act = -2;
  function setActive(k) {
    if (k === act) return;
    const now = performance.now(), from = k >= 0 ? k : act;
    act = k;
    for (const q of bubbles) {
      const n = Math.abs(q.k - k);
      tset(q.d, k < 0 ? REST[q.k] : n === 0 ? OUT : q.k < k ? Math.max(18 - n * 4, 6) : 2, now, from < 0 ? 0 : Math.abs(q.k - from) * stag);
      q.s.sil.classList.toggle("hi", q.k === (k < 0 ? FAV : k));
    }
    read.textContent = k < 0 ? "rest" : k + 1 + (k ? " messages" : " message");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "chatsupport",
  means: "A chat on a phone in its stand: the speech bubble under the pointer pops out of the screen, and the messages before it follow.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[168, 73], [183, 118], [221, 193], null],
  mount,
});
