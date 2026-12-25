/**
 * Split the bill: a round cafe table on a pedestal, three plates and cups
 * round its edge, and three equal coin stacks gathered in the middle. The
 * pointer picks a seat by its angle round the table: that seat's stack slides
 * out onto its plate, the other two slide part way after it. At rest one
 * stack is already half way to its plate, bright. The slider is the stagger.
 *
 * The pattern: one of a few round a ring; the hit is the angle of the
 * pointer on the fixed plane of the table top.
 */
const {
  Cam, facing, fit, lerp, open, poly, prism, proj, ringAt, rrect, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 40, TR = 44, PR = 30, CR = 4, COIN = 1.8, NC = 6, FAV = 1;
const ANG = [45, 165, 285].map((d) => (d * Math.PI) / 180), REST = [0, 0.5, 0];
const disc = (cx, cy, r, n = 8) => rrect(cx - r, cy - r, cx + r, cy + r, r, n);
const at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-TR, -TR, 0], [TR, TR, 0], [TR, -TR, TZ], [-TR, TR, TZ], [-TR, -TR, TZ + 12]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (parent, cx, cy, r, z0, z1, b = 0.8) => put(solid(parent), prism(P, front, disc(cx, cy, r, r > 10 ? 16 : 8), disc(cx, cy, r - b, r > 10 ? 16 : 8), z0, z1));

  // the table: a cross foot, a pedestal and a round top
  cyl(g, 0, 0, 18, 0, 3, 1.4);
  cyl(g, 0, 0, 3.4, 3, TZ - 3);
  cyl(g, 0, 0, TR, TZ - 3, TZ, 1.6);

  // plates and cups, far to near
  const items = [];
  ANG.forEach((a) => {
    items.push({ kind: "plate", p: at(a, PR) });
    items.push({ kind: "cup", p: at(a + 0.5, PR + 5) });
  });
  items.sort((u, v) => u.p[0] + u.p[1] - (v.p[0] + v.p[1])).forEach(({ kind, p: [x, y] }) => {
    if (kind === "plate") {
      const pl = solid(g);
      put(pl, prism(P, front, disc(x, y, 9.5, 10), disc(x, y, 8.6, 10), TZ, TZ + 1.4));
      mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, 6, 10), TZ + 1.4)) }, pl.g);
    } else {
      cyl(g, x, y, 4.2, TZ, TZ + 0.8, 0.6);
      cyl(g, x, y, 2.6, TZ + 0.8, TZ + 6.5, 0.5);
    }
  });

  // the three coin stacks
  const layer = mk("g", {}, g);
  const stacks = ANG.map((a, k) => {
    const grp = mk("g", {}, layer);
    return { k, a, el: solid(grp), lines: mk("path", { class: "nf lo" }, grp), t: tween(REST[k]), last: NaN, d: 0 };
  });
  function draw(s, t) {
    if (t === s.last) return;
    s.last = t;
    const [x, y] = at(s.a, lerp(7, PR, t)), z0 = TZ + 1.4 * Math.min(1, Math.max(0, (t - 0.62) / 0.2));
    s.d = x + y;
    put(s.el, prism(P, front, disc(x, y, CR), disc(x, y, CR - 0.7), z0, z0 + NC * COIN));
    let d = "";
    for (let i = 1; i < NC; i++) d += open(ringAt(P, run(disc(x, y, CR), front), z0 + i * COIN));
    s.lines.setAttribute("d", d);
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    stacks.forEach((s) => { draw(s, tval(s.t, now)); if (!tdone(s.t, now)) moving = true; });
    const order = stacks.slice().sort((u, v) => u.d - v.d), key = order.map((s) => s.k).join();
    if (key !== painted) { painted = key; order.forEach((s) => layer.appendChild(s.el.g.parentNode)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the seat nearest the pointer's angle on the table top
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (Math.hypot(x, y) > TR + 6 || Math.hypot(x, y) < 4) return -1;
    let best = -1, bd = Infinity;
    ANG.forEach((a, k) => { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - a), Math.cos(Math.atan2(y, x) - a))); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    stacks.forEach((s, k) => {
      tset(s.t, a < 0 ? REST[k] : k === a ? 1 : 0.3, now, from < 0 || k === from ? 0 : stag);
      s.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "⅓ · " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "splitbill",
  means: "A cafe table with three plates: the coin stack for the seat under the pointer slides onto its plate, the others follow part way.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[121, 106], [200, 173], [279, 106], null],
  mount,
});
