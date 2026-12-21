/**
 * Smart routines: a home assistant's day on one base. A round day dial lies
 * in front, hour dots round its rim and a hand on a hub; behind it stand a
 * window with a roller blind, a coffee machine with its cup, and a floor lamp.
 * The pointer sets the hour by its angle round the dial: the hand swings to it
 * and the routine runs, the blind rolls up by day, the cup slides under the
 * spout at breakfast, the lamp throws its pool of light from evening to dawn, and
 * the device that just switched is bright. At rest it is seven, coffee time.
 * The slider is how quickly the hand follows.
 *
 * The pattern: a continuous aim (terrain's spring, on the hand's angle) that
 * drives discrete states; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS, tdone, tset, tval, tween, facing,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DX = 0, DY = 16, DR = 17, A0 = -0.75 * Math.PI, REST = 7;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const ang = (h) => A0 + (h / 24) * Math.PI * 2;
const state = (h) => ({ blind: h >= 6 && h < 20, cup: h >= 6 && h < 9, lamp: h >= 18 || h < 6, hi: h >= 6 && h < 9 ? 1 : h >= 9 && h < 18 ? 0 : 2 });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-40, -32, -3], [44, 38, -3], [44, -32, -3], [-40, 38, -3], [-18, -24, 46], [30, -18, 42]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -32, 44, 38, 10, 2);
  put(solid(g), prism(P, front, br, bi, -3, 0));

  // the window, blind slats and rail on its near face
  const win = solid(g);
  const [wr, wi] = rings(-32, -27, -4, -23, 1.5, 0.6);
  put(win, prism(P, front, wr, wi, 0, 46));
  mk("path", { class: "nf lo", d: poly([P(-28, -23, 12), P(-8, -23, 12), P(-8, -23, 40), P(-28, -23, 40)]) }, win.g);
  const slats = mk("path", { class: "nf lo" }, win.g), rail = mk("path", { class: "nf sil" }, win.g), bz = tween(32);
  // the coffee machine and its cup
  const cof = solid(g);
  const [cr, ci] = rings(2, -28, 18, -16, 3, 1);
  put(cof, prism(P, front, cr, ci, 0, 26));
  const [hr, hi] = rings(2, -28, 18, -9, 3, 1);
  put(solid(g), prism(P, front, hr, hi, 18, 26));
  put(solid(g), prism(P, front, disc(10, -12, 1.3, 12), null, 15, 18));
  const [tr, ti] = rings(4, -16, 16, -8, 2, 0.6);
  put(solid(g), prism(P, front, tr, ti, 0, 1.5));
  const cup = solid(g), cy = tween(-12);
  // the lamp, its pool of light on the base
  const pool = mk("path", { class: "nf dash" }, g), pr = tween(2);
  put(solid(g), prism(P, front, disc(31, -16, 5), disc(31, -16, 4), 0, 2));
  put(solid(g), prism(P, front, disc(31, -16, 1, 12), null, 2, 31));
  const lamp = solid(g);
  lamp.sil.setAttribute("d", poly(hull(ringAt(P, disc(31, -16, 9, 32), 30).concat(ringAt(P, disc(31, -16, 5, 32), 40)))));
  lamp.cr.setAttribute("d", poly(ringAt(P, disc(31, -16, 4.2, 32), 40)));
  const devs = [win, cof, lamp];

  // the dial: disc, hour dots, hand, hub
  put(solid(g), prism(P, front, disc(DX, DY, DR, 64), disc(DX, DY, DR - 1.4, 64), 0, 3));
  for (let h = 0; h < 24; h++) place(flatDot(g, C, h % 6 ? 0.7 : 1.2, h % 6 ? "dot off" : "dot m"), P(DX + 14 * Math.cos(ang(h)), DY + 14 * Math.sin(ang(h)), 3));
  const hand = solid(g);
  put(solid(g), prism(P, front, disc(DX, DY, 2.6, 20), disc(DX, DY, 1.8, 20), 3, 5.5));
  const sp = spring(ang(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let handLast = NaN, devLast = "";

  function drawHand(a) {
    if (Math.abs(a - handLast) < 1e-4) return;
    handLast = a;
    const c = Math.cos(a), s = Math.sin(a), n = [-s, c], w = 1.3;
    const pts = [[-2, -w], [12, -w * 0.6], [12, w * 0.6], [-2, w]].map(([u, v]) => ({ u: DX + u * c + v * n[0], v: DY + u * s + v * n[1], nu: 0, nv: 0 }));
    const sh = (z) => pts.map((q) => P(q.u, q.v, z));
    hand.sil.setAttribute("d", poly(hull(sh(3).concat(sh(4.5)))));
    hand.cr.setAttribute("d", "");
  }
  function drawDevs(now) {
    const b = tval(bz, now), y = tval(cy, now), r = tval(pr, now), key = b + "," + y + "," + r;
    if (key === devLast) return;
    devLast = key;
    let d = "";
    for (let z = 39; z > b; z -= 2.5) d += seg(P(-28, -23, z), P(-8, -23, z));
    slats.setAttribute("d", d);
    rail.setAttribute("d", seg(P(-28, -22.6, b), P(-8, -22.6, b)));
    put(cup, prism(P, front, disc(10, y, 3, 20), disc(10, y, 2.3, 20), 1.5, 7.5));
    pool.setAttribute("d", r > 3 ? poly(ringAt(P, disc(31, -16, r, 40), 0.1)) : "");
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(sp, dt);
    drawHand(sp.x);
    drawDevs(now);
    return m || !tdone(bz, now) || !tdone(cy, now) || !tdone(pr, now);
  });
  bag.add(B.unregister);

  let hour = -1;
  function setHour(h, live) {
    sp.t = sp.t + wrap(ang(h) - sp.t);
    if (h !== hour) {
      hour = h;
      const st = state(h), now = performance.now();
      tset(bz, st.blind ? 32 : 13, now, 0);
      tset(cy, st.cup ? -12 : -2, now, 0);
      tset(pr, st.lamp ? 17 : 2, now, 0);
      devs.forEach((dv, k) => dv.sil.classList.toggle("hi", k === st.hi));
      hand.sil.classList.toggle("hi", st.hi < 0);
    }
    read.textContent = live ? String(h).padStart(2, "0") + " h" : "rest";
    B.wake();
  }
  setHour(REST, false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -44 || x > 48 || y < -36 || y > 42) { setHour(REST, false); return; }
      const a = Math.atan2(y - DY, x - DX);
      setHour(Math.floor((((a - A0) / (Math.PI * 2)) * 24 + 48) % 24), true);
    },
    leave: () => setHour(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "chatops",
  means: "A smart home's day dial: the pointer sets the hour, and the blind, coffee machine and lamp switch in turn.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 159], [209, 200], [213, 269], null],
  mount,
});
