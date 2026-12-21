/**
 * Checkout belt: a long checkout counter with a rubber belt along its top,
 * rollers showing at the belt's ends, a divider bar lying across it, and the
 * till at the far end, a drawer box with a tilted screen on a post. Five
 * items of different shapes wait on the belt. The pointer picks an item:
 * it and every item ahead of it ride the belt up to the till, staggered from
 * the one chosen. At rest the first item is at the till, bright. The slider
 * is the stagger.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 112, Y0 = 0, Y1 = 26, H = 22, BY0 = 3, BY1 = 23, ADV = 12;
// items: x start, width, depth, height, corner radius
const IT = [[10, 9, 10, 12, 1.5], [24, 12, 12, 7, 2.5], [41, 7, 7, 16, 3], [53, 14, 9, 9, 1.5], [72, 8, 8, 11, 4]];
const FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-2, Y0 - 2, 0], [L + 30, Y1 + 2, 0], [L + 30, Y0 - 2, 0], [-2, Y1 + 2, 0], [L + 18, 4, H + 34], [0, 0, H + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (sol, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(sol, prism(P, front, o, i, z0, z1)); };

  // counter and belt
  const counter = solid(g);
  box(counter, -2, Y0 - 2, L + 2, Y1 + 2, 3, 1.2, 0, H);
  mk("path", { class: "nf lo", d: seg(P(L + 2, 6, 4), P(L + 2, 6, H - 5)) + seg(P(L + 2, Y1 - 4, 4), P(L + 2, Y1 - 4, H - 5)) }, counter.g);
  const belt = solid(g);
  box(belt, 2, BY0, L - 2, BY1, 4, 1.6, H, H + 1.6);
  const roll = [];
  for (let x = 8; x < L - 4; x += 8) roll.push(seg(P(x, BY0 + 2, H + 1.6), P(x, BY1 - 2, H + 1.6)));
  mk("path", { class: "nf lo", d: roll.join("") }, belt.g);
  // divider bar lying across the belt behind the items
  box(solid(g), 3, BY0 + 1, 7, BY1 - 1, 2, 0.6, H + 1.6, H + 5);

  const items = IT.map(([x, w, d, h, r], k) => ({ k, x, w, d, h, r, el: solid(g), dx: tween(k === FAV ? ADV + 18 : 0), last: NaN }));

  // the till at the far end: drawer box, post, tilted screen
  box(solid(g), L + 4, Y0, L + 28, Y1, 3, 1.2, 0, H + 6);
  box(solid(g), L + 14, 10, L + 18, 14, 1.5, 0.6, H + 6, H + 20);
  const scr = solid(g);
  const sc = [[L + 10, 4, H + 20], [L + 10, 22, H + 20], [L + 18, 22, H + 33], [L + 18, 4, H + 33]];
  const scf = sc.map((p) => [p[0] - 1.6, p[1], p[2] + 0.4]);
  scr.sil.setAttribute("d", polyHull(sc.concat(scf)));
  scr.cr.setAttribute("d", open([sc[0], sc[1], sc[2]].map((p) => P(p[0] - 1.6, p[1], p[2] + 0.4))));
  function polyHull(pts) { return HL.poly(HL.hull(pts.map((p) => P(...p)))); }

  function draw(it, dx) {
    if (dx === it.last) return;
    it.last = dx;
    const x0 = it.x + dx, yc = 13;
    box(it.el, x0, yc - it.d / 2, x0 + it.w, yc + it.d / 2, it.r, 0.8, H + 1.6, H + 1.6 + it.h);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    items.forEach((it) => { draw(it, tval(it.dx, now)); if (!tdone(it.dx, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x + it.w / 2, 13, H + it.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dx = a < 0 ? (k === FAV ? ADV + 18 : 0) : k >= a ? clamp(ADV + 6 * (a === k ? 1 : 0), 0, L) : 0;
      tset(it.dx, dx, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : IT.length - a + " items";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "checkoutbelt",
  means: "A checkout belt: the item under the pointer and those ahead of it ride the belt up to the till.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[112, 96], [160, 106], [214, 126], null],
  mount,
});
