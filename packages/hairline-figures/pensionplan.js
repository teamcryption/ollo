/**
 * Pension plan: a nest of twigs on a post, holding four golden eggs in a row.
 * The pointer picks an egg by where it is along the row: it rises out of the
 * nest on a column of coins, the eggs beside it rise on shorter columns,
 * staggered from it. At rest one egg sits a little raised on a few coins,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the egg whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, ER = 5, EH = 13, NZ0 = 40, NZ1 = 54, FLOOR = 44, COIN = 2.4, LIFT = 31.2, FAV = 2;
const LIFTS = [16.8, 21.6, 26.4, 31.2];
const EX = [-10.6, -3.5, 3.5, 10.6], REST = [0, 0, 7.2, 2.4];
const disc = (cx, cy, r, n = 6) => rrect(cx - r, cy - r, cx + r, cy + r, r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-18, -18, -3], [18, 18, -3], [-26, 26, NZ1], [26, -26, NZ1], [26, 26, NZ1], [-10, 10, FLOOR + LIFT + EH], [10, -10, FLOOR + LIFT + EH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the post on its foot
  put(solid(g), prism(P, front, disc(0, 0, 16, 10), disc(0, 0, 14.6, 10), -3, 0));
  put(solid(g), prism(P, front, disc(0, 0, 4), disc(0, 0, 3.2), 0, NZ0 + 2));

  // the nest: a flared bowl, its opening, then eggs, then its front wall over them
  const foot = rrect(-15, -15, 15, 15, 15, 12), top = rrect(-26, -26, 26, 26, 26, 12);
  const bowl = solid(g);
  bowl.sil.setAttribute("d", poly(hull(ringAt(P, foot, NZ0).concat(ringAt(P, top, NZ1)))));
  bowl.cr.setAttribute("d", poly(ringAt(P, rrect(-23, -23, 23, 23, 23, 12), NZ1 - 0.5)));

  const eggs = EX.map((x, k) => {
    const grp = mk("g", {}, g);
    return { k, x, y: -x, col: solid(grp), coins: mk("path", { class: "nf lo" }, grp), egg: solid(grp), z: tween(REST[k]), last: NaN };
  });

  const ft = run(top, front), ff = run(foot, front);
  const wall = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(ringAt(P, ft, NZ1).concat(ringAt(P, ff, NZ0).reverse())) }, wall);
  const twigs = [];
  for (let i = 1; i < 4; i++) {
    const t = i / 4, r = 15 + 11 * t, z = NZ0 + (NZ1 - NZ0) * t, ring = run(rrect(-r, -r, r, r, r, 12), front);
    twigs.push(open(ringAt(P, ring.slice(i % 2, ring.length - ((i + 1) % 2) * 2), z)));
  }
  mk("path", { class: "nf lo", d: twigs.join("") }, wall);

  function draw(e, lift) {
    if (lift === e.last) return;
    e.last = lift;
    const z0 = FLOOR + lift;
    if (lift > 0.3) {
      put(e.col, prism(P, front, disc(e.x, e.y, 4), disc(e.x, e.y, 3.2), FLOOR, z0));
      let d = "";
      for (let z = FLOOR + COIN; z < z0 - 0.5; z += COIN) d += open(ringAt(P, run(disc(e.x, e.y, 4), front), z));
      e.coins.setAttribute("d", d);
    } else { e.col.sil.setAttribute("d", ""); e.col.cr.setAttribute("d", ""); e.coins.setAttribute("d", ""); }
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = 0.02 + 0.96 * (i / 8), r = ER * Math.sqrt(1 - (2 * t - 1) ** 2) * (1.08 - 0.22 * t);
      pts.push(...ringAt(P, disc(e.x, e.y, Math.max(r, 0.3)), z0 + EH * t));
    }
    e.egg.sil.setAttribute("d", poly(hull(pts)));
    e.egg.cr.setAttribute("d", open(ringAt(P, run(disc(e.x, e.y, ER * 0.82), front), z0 + EH * 0.32)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    eggs.forEach((e) => { draw(e, tval(e.z, now)); if (!tdone(e.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the egg whose resting middle is nearest the pointer's x
  const mids = eggs.map((e) => P(e.x, e.y, FLOOR + EH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && sy > mids[best][1] - 110 && sy < mids[best][1] + 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    eggs.forEach((e, k) => {
      const d = Math.abs(k - a);
      const z = a < 0 ? REST[k] : d === 0 ? LIFTS[k] : d === 1 ? 9.6 : 2.4;
      tset(e.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      e.egg.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(LIFTS[a] / COIN) + " coins";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pensionplan",
  means: "A nest egg on a post: the golden egg under the pointer rises on a column of coins, its neighbours rise less after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[152, 114], [184, 114], [248, 114], null],
  mount,
});
