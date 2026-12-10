/**
 * Card sorter: a long cabinet with a card hopper at one end and a row of
 * pockets along its top, each pocket holding a stack of punched cards. The
 * pointer picks a pocket by where it stands: every pocket up to it fills
 * with cards, staggered out from the pointer, and those past it run low. At
 * rest the stacks are uneven, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the pocket
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, STEP = 10, PX0 = 18, TOP = 28, LIP = 6, FAV = 2;
const L = PX0 + N * STEP + 2;
const REST = [10, 4, 14, 6, 2, 8, 3];
const FULL = (i) => 12 + ((i * 7) % 5) * 2.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [L, 26, 0], [L, 0, 0], [0, 26, 0], [8, 13, 52], [L - 6, 13, TOP + 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(0, 0, L, 26, 4, 1.4, 0, TOP);
  mk("path", { class: "nf lo", d: seg(P(L, 6, 8), P(L, 20, 8)) + seg(P(L, 6, 20), P(L, 20, 20)) }, g);
  // the hopper: a box with the deck standing in it
  box(2, 4, 14, 22, 2, 0.8, TOP, TOP + 14);
  box(4, 6, 12, 20, 1, 0.5, TOP + 6, TOP + 21);
  box(2, 20, 14, 22, 1, 0.4, TOP, TOP + 14);

  const pk = [];
  for (let k = 0; k < N; k++) {
    const x = PX0 + k * STEP, grp = mk("g", {}, g);
    box(x, 4, x + 8, 22, 1.5, 0.6, TOP, TOP + LIP, grp);
    const el = solid(grp), edges = mk("path", { class: "nf lo" }, el.g);
    box(x, 20, x + 8, 22, 1, 0.4, TOP, TOP + LIP, grp);
    pk.push({ k, x, el, edges, h: tween(REST[k]), last: NaN });
  }

  function draw(p, h) {
    if (h === p.last) return;
    p.last = h;
    const [r, i] = rings(p.x + 1, 6, p.x + 7, 20, 1, 0.5);
    put(p.el, prism(P, front, r, i, TOP, TOP + 1 + h));
    let d = "";
    for (let z = TOP + LIP + 2; z < TOP + h - 0.5; z += 2) d += seg(P(p.x + 1.6, 20, z), P(p.x + 6.4, 20, z));
    p.edges.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pk) { draw(p, tval(p.h, now)); if (!tdone(p.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = pk.map((p) => P(p.x + 4, 20, TOP + LIP));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let n = 0;
    pk.forEach((p, k) => {
      const h = a < 0 ? REST[k] : k <= a ? FULL(k) : 1;
      n += h * 4;
      tset(p.h, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : n + " cards";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cardsorter",
  means: "A punched-card sorter: the pockets fill with cards up to the one under the pointer, spreading out from it.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[138, 121], [179, 141], [266, 184], null],
  mount,
});
