/**
 * Snowman yard: a snowman of three balls on a snowy lawn, with a top hat, a
 * scarf, a carrot nose and stick arms, a picket fence behind and a sled in
 * front. The pointer picks a part by its height: the stack opens above and
 * below it, the widest gaps beside the pick, staggered out from it, as if the
 * balls were being stacked again. At rest it stands whole, the hat bright.
 * The slider is how wide the gaps open.
 *
 * The pattern: one of many in a single stack; the hit is the pointer's screen
 * y against the parts' resting bands.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 52, Y = 46, R = [23, 17, 14.5], ZC = [19, 49, 75], TOP = 89;
const CM = [40, 95, 135, 160], NAMES = 4, STAG = 55;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const S = 1.75, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [112, 0, -5], [0, 100, -5], [112, 100, -5], [X, Y, 144]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const round = (c, r, n = 44) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]);
  const limb = (a, b, r, q = r) => poly(hull(round(a, r, 14).concat(round(b, q, 14))));

  const [lr, li] = rings(0, 0, 112, 100, 20, 2);
  put(solid(g), prism(P, front, lr, li, -5, 0));
  // the fence: two rails behind pointed pickets along the two far edges
  const rails = (z) => [P(7, 92, z), P(7, 7, z), P(104, 7, z)];
  const board = (u, along) => {
    const at = (s, z) => (along ? P(u + s, 9, z) : P(9, u + s, z));
    mk("path", { class: "sil", d: poly(fillet([at(-3.2, 0), at(3.2, 0), at(3.2, 21), at(0, 27), at(-3.2, 21)], [0.5, 0.5, 1.5, 1.5, 1.5], 3)) }, g);
  };
  for (const z of [8, 18]) mk("path", { class: "nf lo", d: open(rails(z)) + open(rails(z + 2.4)) }, g);
  for (let i = 7; i >= 0; i--) { const u = 16 + i * 11.6; if (u < 100) { board(u, true); if (u < 92) board(u, false); } }

  // a drift round the snowman's foot
  mk("path", { class: "lo", d: poly(ringAt(P, disc(X, Y, 25), 0)) }, g);

  const stack = [0, 1, 2, 3].map((k) => ({ k, g: mk("g", {}, g), z: tween(0), last: NaN, main: [] }));
  const add = (k, cls, d) => { const el = mk("path", { class: cls, d }, stack[k].g); if (cls.startsWith("sil")) stack[k].main.push(el); return el; };
  const ballAt = (k) => P(X, Y, ZC[k]);
  // a point on a ball's near face: s to the right, u up, both in screen units of the ball's radius
  const on = (k, s, u) => { const c = ballAt(k); return [c[0] + s * R[k] * S, c[1] - u * R[k] * S]; };
  const dots = (k, list, r) => list.forEach(([s, u]) => mk("circle", { class: "dot m", cx: on(k, s, u)[0], cy: on(k, s, u)[1], r }, stack[k].g));

  add(0, "sil", poly(round(ballAt(0), R[0] * S, 64)));
  add(0, "nf lo", open([0.15, 0.4, 0.65, 0.9].map((a) => on(0, 0.82 * Math.cos(-a), 0.82 * Math.sin(-a)))));
  dots(0, [[0.12, 0.5]], 2.6);
  // the middle: arms behind it, buttons down its front
  for (const s of [-1, 1]) {
    const a = on(1, s * 0.8, 0.25), b = [a[0] + s * 34, a[1] - 20], c = [a[0] + s * 24, a[1] - 14];
    add(1, "sil", limb(b, [b[0] - s * 3, b[1] - 11], 1.4, 1));
    add(1, "sil", limb(c, [c[0] + s * 13, c[1] + 2], 1.5, 1));
    add(1, "sil", limb(a, b, 2.2, 1.5));
  }
  add(1, "sil", poly(round(ballAt(1), R[1] * S, 56)));
  dots(1, [[0.14, 0.4], [0.16, 0], [0.14, -0.4]], 2.6);
  // the head, with its scarf round the neck and one end hanging
  add(2, "sil", poly(round(ballAt(2), R[2] * S, 48)));
  dots(2, [[-0.28, 0.14], [0.4, 0.14]], 2.6);
  add(2, "nf lo", open([-0.28, -0.1, 0.1, 0.3, 0.5].map((s) => on(2, s, -0.46 + 1 * (s - 0.1) ** 2))));
  add(2, "sil", poly(hull(round(on(2, 0.08, -0.1), 3.4, 14).concat(round(on(2, 0.98, -0.26), 0.9, 10)))));
  const zs = ZC[2] - 13, tail = P(X + 9.5, Y + 2, zs), [tx, ty] = tail;
  add(2, "sil", poly(fillet([[tx - 5, ty], [tx + 6, ty - 2], [tx + 10, ty + 26], [tx - 1, ty + 28]], [2, 2, 2, 2], 4)));
  add(2, "nf lo", seg([tx - 2.4, ty + 20], [tx + 8.4, ty + 18]) + seg([tx - 2, ty + 23.6], [tx + 9, ty + 21.6]));
  const arc = (r, z) => Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - 0.25) * Math.PI; return P(X + r * Math.cos(a), Y + r * Math.sin(a), z); });
  add(2, "sil", poly(fillet([...arc(12.4, zs - 2), ...arc(12.4, zs + 4.5).reverse()], Array(42).fill(2), 2)));
  // the hat: a brim, then a crown with its band
  add(3, "sil", poly(hull(ringAt(P, disc(X, Y, 13.5, 48), TOP - 2).concat(ringAt(P, disc(X, Y, 13.5, 48), TOP)))));
  add(3, "sil", poly(hull(ringAt(P, disc(X, Y, 8.6), TOP).concat(ringAt(P, disc(X, Y, 9.6), TOP + 17)))));
  add(3, "nf lo", poly(ringAt(P, disc(X, Y, 8.2), TOP + 17)));
  add(3, "nf lo", open(ringAt(P, disc(X, Y, 8.9).filter((q) => q.nu + q.nv > -0.1).sort((a, b) => a.nu - a.nv - b.nu + b.nv), TOP + 5)));

  // the sled: two curled runners under three slats
  const sled = mk("g", {}, g), runner = (y) => open([[62, 0.8], [98, 0.8], [104, 3], [106, 7], [104, 10.5], [100, 10]].map(([x, z]) => P(x, y, z)));
  mk("path", { class: "nf", d: runner(76) }, sled);
  for (const x of [68, 92]) mk("path", { class: "nf lo", d: seg(P(x, 76, 1), P(x, 76, 7)) + seg(P(x, 92, 1), P(x, 92, 7)) }, sled);
  for (const y of [73, 80, 87]) { const [a, b] = rings(60, y, 100, y + 6, 1.8, 0.8); put(solid(sled), prism(P, front, a, b, 7, 9)); }
  mk("path", { class: "nf", d: runner(93) }, sled);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of stack) {
      const z = tval(s.z, now);
      if (z !== s.last) { s.last = z; s.g.setAttribute("transform", `translate(0 ${(P(0, 0, 0)[1] - P(0, 0, z)[1]) * -1})`); }
      if (!tdone(s.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: resting bands, split where one part meets the next
  const cuts = [36, 62, 88].map((z) => P(X, Y, z)[1]), cx = P(X, Y, 0)[0];
  const hit = ([sx, sy]) => (Math.abs(sx - cx) > 95 || sy < 20 || sy > P(X, Y, 0)[1] + 36 ? -1 : cuts.filter((c) => sy < c).length);

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let z = 0;
    stack.forEach((s, k) => {
      if (a >= 0 && k > 0) z += gap * (k === a || k === a + 1 ? 1 : 0.4);
      tset(s.z, a < 0 ? 0 : z, now, from < 0 ? 0 : Math.abs(k - from) * STAG);
      s.main.forEach((el) => el.classList.toggle("hi", k === (a < 0 ? NAMES - 1 : a)));
    });
    read.textContent = a < 0 ? "rest" : CM[a] + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; if (act >= 0) setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "snowmanyard",
  means: "A snowman by a fence: the part under the pointer comes loose, and the snowballs open up and stack again around it.",
  rules: [1, 2, 5, 6],
  range: [5, 10, 14],
  tour: [[200, 205], [200, 160], [200, 90], null],
  mount,
});
