/**
 * Casualty: an A&E triage bay cut away to two walls on one slab, a window
 * in the back wall, a reclining treatment chair with arm and leg rests, a
 * wheeled vitals stand with its monitor, and an L-shaped ceiling rail with a
 * pleated curtain. The pointer along the bay draws the curtain across the
 * front, its pleats spreading as it goes. At rest the curtain is gathered
 * near the wall, bright. The slider is how far it can close.
 *
 * The pattern: a continuous answer (spring) from the pointer on the ground.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 80, FY = 64, WH = 66, RY = 60, RZ = 64, NP = 12, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, -3], [FX, FY, -3], [FX, 0, WH], [0, FY, -3], [0, FY, WH], [0, 0, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const inset = (ring, b) => ring.map((q) => ({ ...q, u: q.u - b * q.nu, v: q.v - b * q.nv }));
  const slant = (f, t, z0, z1) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(ringAt(P, f, z0).concat(ringAt(P, t, z1))))); s.cr.setAttribute("d", poly(ringAt(P, inset(t, 0.8), z1))); return s; };

  box(0, 0, FX, FY, -3, 0, 6, 2);
  const wa = box(0, 0, FX, 4, 0, WH, 2, 0.8);
  const win = (x0, x1, z0, z1) => poly(fillet([P(x0, 4, z0), P(x1, 4, z0), P(x1, 4, z1), P(x0, 4, z1)], [1.5, 1.5, 1.5, 1.5], 3));
  mk("path", { class: "nf lo", d: win(44, 72, 32, 56) + win(46, 72 - 16, 34, 54) + win(58, 70, 34, 54) }, wa.g);
  box(0, 0, 4, FY, 0, WH, 2, 0.8);

  // the vitals stand: castors, a pole, a basket and the monitor with its trace
  box(25, 7, 37, 19, 0, 2.5, 3, 1);
  box(30, 12, 32.5, 14.5, 2.5, 40, 1, 0.4);
  box(26, 9, 36, 17, 20, 25, 1.5, 0.6);
  const mon = box(24, 11, 38, 15, 40, 51, 1.5, 0.6);
  const tr = [[26, 45], [29, 45], [30, 48.5], [31.5, 42.5], [33, 46], [36, 46]].map(([x, z]) => P(x, 15, z));
  mk("path", { class: "nf lo", d: poly([P(25.5, 15, 41.5), P(36.5, 15, 41.5), P(36.5, 15, 49.5), P(25.5, 15, 49.5)]) + tr.slice(1).map((p, i) => seg(tr[i], p)).join("") }, mon.g);

  // the treatment chair: pedestal, seat, reclined back, arms and a leg rest
  box(46, 22, 56, 34, 0, 12, 3, 1);
  slant(rrect(42, 19, 61, 25, 2.5, 5), rrect(42, 11, 61, 16, 2.5, 5), 15, 44);
  box(42, 20, 61, 37, 12, 17, 3, 1.2);
  box(39, 22, 42, 35, 17, 23, 1.2, 0.5);
  slant(rrect(43, 43, 60, 47, 1.8, 4), rrect(43, 35, 60, 40, 1.8, 4), 4, 16);
  box(61, 22, 64, 35, 17, 23, 1.2, 0.5);

  // the ceiling rail, L-shaped from wall to wall, and the curtain on it
  mk("path", { class: "nf", d: seg(P(4, RY, RZ), P(72, RY, RZ)) + seg(P(72, RY, RZ), P(72, 4, RZ)) }, g);
  const cg = mk("g", {}, g), cur = mk("path", { class: "sil hi" }, cg), folds = mk("path", { class: "nf lo" }, cg);

  const ext = spring(REST);
  let last = NaN, act = false;
  function draw(e) {
    const r = Math.round(e * 10) / 10;
    if (r === last) return;
    last = r;
    const top = [], bot = [], f = [];
    for (let i = 0; i <= NP; i++) {
      const x = 5 + (r * i) / NP, y = RY + (i % 2 ? 1.6 : -1.6);
      top.push(P(x, y, RZ - 1)); bot.push(P(x, y, 7 + (i % 2) * 0.8));
      if (i % 2 && i < NP) f.push(seg(P(x, y, RZ - 1), P(x, y, 7.8)));
    }
    cur.setAttribute("d", poly(top.concat(bot.reverse())));
    folds.setAttribute("d", f.join(""));
    read.textContent = act ? Math.round(r * 2.5) + "cm" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(ext, dt); draw(ext.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x] = unproj(C, sx, sy, 0);
    act = true;
    ext.t = clamp(x - 4, 8, reach);
    last = NaN;
    B.wake();
  }
  function leave() { act = false; ext.t = REST; last = NaN; B.wake(); }
  draw(REST);
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "casualty",
  means: "An A&E triage bay with a treatment chair and vitals stand: the pointer draws the pleated curtain across the front.",
  rules: [1, 3, 5, 8],
  range: [30, 62, 66],
  tour: [[150, 245], [187, 270], [120, 225], null],
  mount,
});
