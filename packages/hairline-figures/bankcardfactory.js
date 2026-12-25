/**
 * Card printing: a long card-making machine, a hopper of blank cards at one
 * end, a belt carrying five cards past a chip arm, a post on a back rail
 * with a beam and a pressing head, and the finished cards stacked at the
 * other end. The pointer picks a card on the belt: the arm runs to it, the
 * head presses down, and every card up to it gets its chip, staggered from
 * it. At rest the arm stands over the second card, raised, that card bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by screen x; the arm's
 * paint order follows the card it stands over.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 18, N = 5, CX = [36, 60, 84, 108, 132], JIT = [0, 1, -1, 0.5, -0.5], FAV = 1, UP = 34, DOWN = 20.5;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-4, -14, 0], [172, 42, 0], [172, -14, 0], [-4, 42, 0], [CX[0], -8, 56], [CX[4], -8, 56]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const stack = (x0, x1, n) => {
    const s = box(x0, 9, x1, 31, BZ, BZ + n * 1.6, 2, 0.8);
    let r = "";
    for (let i = 1; i < n; i++) r += open(ringAt(P, run(rrect(x0, 9, x1, 31, 2, 4), front), BZ + i * 1.6));
    mk("path", { class: "nf lo", d: r }, s.g);
    return s;
  };

  // the machine: body with a back rail, the belt's edges, a panel on the front
  const body = box(-4, -14, 172, 42, 0, BZ, 5, 1.8);
  mk("path", {
    class: "nf lo",
    d: seg(P(24, 6, BZ), P(144, 6, BZ)) + seg(P(24, 34, BZ), P(144, 34, BZ)) + seg(P(8, -8, BZ), P(160, -8, BZ)) + seg(P(8, -4, BZ), P(160, -4, BZ))
      + poly([P(60, 42, 5), P(110, 42, 5), P(110, 42, 13), P(60, 42, 13)]),
  }, body.g);
  stack(2, 18, 8);

  // the cards on the belt, each with its chip, painted far to near
  const cards = CX.map((x, k) => {
    const grp = mk("g", {}, g), y = JIT[k], s = box(x - 7, 9 + y, x + 7, 31 + y, BZ, BZ + 1.2, 1.6, 0.6, grp);
    const chip = mk("path", { class: "nf" }, grp);
    return { k, x, grp, s, chip, d: poly(ringAt(P, rrect(x - 4, 12 + y, x + 1, 17 + y, 1, 3), BZ + 1.2)), c: tween(k <= FAV ? 1 : 0), shown: null };
  });
  const out = stack(150, 166, 9);

  // the arm: post on the rail, beam, rod and pressing head
  const arm = mk("g", {}, g), post = solid(arm), beam = solid(arm), rod = solid(arm), head = solid(arm);
  const ax = tween(CX[FAV]), hz = tween(UP);
  let last = "";
  function drawArm(x, z) {
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === last) return;
    last = key;
    put(post, prism(P, front, disc(x, -6, 3.2), disc(x, -6, 2.2), BZ, 56));
    put(rod, prism(P, front, disc(x, 20, 1.3, 10), disc(x, 20, 0.7, 10), z + 7, 51));
    const [hr, hi] = rings(x - 5, 15, x + 5, 25, 2, 0.8);
    put(head, prism(P, front, hr, hi, z, z + 7));
    const [br, bi] = rings(x - 3.5, -9, x + 3.5, 25, 2, 0.8);
    put(beam, prism(P, front, br, bi, 51, 55.5));
    const next = cards.find((c) => c.x > x + 8);
    if (next) { if (arm.nextSibling !== next.grp) next.grp.before(arm); } else if (arm.nextSibling !== out.g) out.g.before(arm);
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(ax, now) || !tdone(hz, now);
    drawArm(tval(ax, now), tval(hz, now));
    for (const c of cards) {
      const on = tval(c.c, now) > 0.5;
      if (on !== c.shown) { c.shown = on; c.chip.setAttribute("d", on ? c.d : ""); }
      if (!tdone(c.c, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cards.map((c) => P(c.x, 20, BZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), r = a < 0 ? FAV : a, from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, k) => {
      tset(c.c, k <= r ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === r);
    });
    tset(ax, CX[r], now, 0);
    tset(hz, a < 0 ? UP : DOWN, now, a < 0 ? 0 : 250);
    read.textContent = a < 0 ? "rest" : r + 1 + " cards";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bankcardfactory",
  means: "A card-making machine: the chip arm runs to the card under the pointer and presses, chipping every card up to it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[167, 158], [194, 171], [221, 185], null],
  mount,
});
