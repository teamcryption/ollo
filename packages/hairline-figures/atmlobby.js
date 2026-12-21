/**
 * ATM lobby: a glass lobby corner, its panes split by mullions, two cash
 * machines under their hoods against the back glass, and a queue rail of
 * posts and ropes in front. The pointer picks a machine by which half of
 * the floor it is over: its card slides in and a fan of notes comes out of
 * the dispenser, the other machine answering a little after. At rest one
 * machine has a card waiting, the other notes out, bright.
 *
 * The pattern: one of a few in a row; hit read on the ground plane.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 54, GH = 50, MX = [14, 48], MW = 22, MY = 15, CARD = [6, 1], NOTE = [0, 6], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-3, -3, -4], [W + 3, D + 3, -4], [W + 3, -3, -4], [-3, D + 3, -4], [0, 0, GH], [W, 0, GH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-3, -3, W + 3, D + 3, -4, 0, 3, 1.4);
  // the glass: two thin walls, mullions on their faces, a door gap in the side wall
  box(0, 0, W, 1.6, 0, GH, 0.8, 0.5);
  box(0, 0, 1.6, 22, 0, GH, 0.8, 0.5);
  box(0, 40, 1.6, D, 0, GH, 0.8, 0.5);
  let m = "";
  for (const x of [21, 42, 63]) m += seg(P(x, 1.6, 1), P(x, 1.6, GH - 1));
  m += seg(P(1, 1.6, 6), P(W - 1, 1.6, 6)) + seg(P(1.6, 11, 1), P(1.6, 11, GH - 1)) + seg(P(1.6, 47, 1), P(1.6, 47, GH - 1));
  mk("path", { d: m, class: "nf lo" }, g);

  const atms = MX.map((x0, k) => {
    const xm = x0 + MW / 2;
    const body = box(x0, 2, x0 + MW, MY, 0, 40, 2, 1);
    let d = poly(rrect(x0 + 4, 26, x0 + MW - 4, 35, 1, 2).map((q) => P(q.u, MY, q.v)));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) d += poly(rrect(x0 + 4 + c * 3, 15 + r * 3, x0 + 6 + c * 3, 17 + r * 3, 0.4, 1).map((q) => P(q.u, MY, q.v)));
    d += seg(P(xm + 3, MY, 22), P(xm + 9, MY, 22)) + poly(rrect(x0 + 4, 9, x0 + MW - 4, 11, 0.6, 2).map((q) => P(q.u, MY, q.v)));
    mk("path", { d, class: "nf lo" }, body.g);
    box(x0 - 1, 2, x0 + MW + 1, MY + 3, 40, 43, 1.4, 0.7);
    const card = solid(g), notes = solid(g);
    return { k, x0, xm, body, card, notes, c: tween(CARD[k]), n: tween(NOTE[k]), lc: NaN, ln: NaN };
  });
  // the queue rail: posts on round feet, ropes between their tops
  const posts = [10, 30, 50, 70];
  let rope = "";
  posts.forEach((x, i) => {
    box(x - 3, 37, x + 3, 43, 0, 1.4, 3, 1);
    box(x - 1.2, 38.8, x + 1.2, 41.2, 1.4, 17, 1.2, 0.4);
    if (i) rope += seg(P(posts[i - 1] + 1.2, 40, 15.5), P((posts[i - 1] + x) / 2, 40, 12.5)) + seg(P((posts[i - 1] + x) / 2, 40, 12.5), P(x - 1.2, 40, 15.5));
  });
  mk("path", { d: rope, class: "nf" }, g);

  function draw(a, now) {
    const c = tval(a.c, now), n = tval(a.n, now);
    if (c !== a.lc) { a.lc = c; const [o, i] = rings(a.xm + 3.5, MY - 1, a.xm + 8.5, MY + Math.max(0.6, c), 0.5, 0.2); put(a.card, prism(P, front, o, i, 21.6, 22.4)); }
    if (n !== a.ln) { a.ln = n; const [o, i] = rings(a.x0 + 4.5, MY - 1, a.x0 + MW - 4.5, MY + Math.max(0.6, n), 0.6, 0.25); put(a.notes, prism(P, front, o, i, 8.6, 11.4)); }
  }
  const B = register(stage, (_dt, now) => {
    let mv = false;
    for (const a of atms) { draw(a, now); if (!tdone(a.c, now) || !tdone(a.n, now)) mv = true; }
    return mv;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > W + 4 || y < -4 || y > D + 4) return -1;
    return x < W / 2 ? 0 : 1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    atms.forEach((t, k) => {
      const on = k === a, delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(t.c, a < 0 ? CARD[k] : on ? 0.6 : 3, now, delay);
      tset(t.n, a < 0 ? NOTE[k] : on ? 20 : 3, now, delay);
      t.body.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a ? 10 : 5) + " notes";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "atmlobby",
  means: "A glass ATM lobby with two cash machines and a queue rail: the machine on the pointer's side takes a card and pays out notes.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[176, 191], [260, 205], [200, 230], null],
  mount,
});
