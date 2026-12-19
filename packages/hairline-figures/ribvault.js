/**
 * Rib vault: four round piers on a square bay, each sending up a diagonal rib
 * and two wall ribs. The pointer builds the vault: the ribs of the pier nearest
 * it always reach the boss, and the others grow the closer it comes, so at the
 * middle of the bay all of them meet and the vault closes. At rest the vault
 * stands whole. The slider is the reach.
 *
 * The pattern: a continuous answer (a spring per pier) with a falloff; the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AX = 42, AY = 27, ZC = 34, HD = 42, HW = 34, PHI = (72 * Math.PI) / 180;
const PIERS = [[-AX, -AY], [AX, -AY], [-AX, AY], [AX, AY]], REST = [1, 1, 1, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  const EX = AX + 9, EY = AY + 9;
  fit(C, [[-EX, -EY, 0], [EX, EY, -4], [EX, -EY, 0], [-EX, EY, 0], [0, 0, ZC + HD + 5], [-AX, -AY, ZC + 8], [0, -AY, ZC + HW + 3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const [fo, fi] = rings(-EX, -EY, EX, EY, 4, 1.6);
  put(solid(g), prism(P, front, fo, fi, -4, 0));
  // the vault's plan set out on the floor
  mk("path", { class: "nf dash", d: seg(P(-AX, -AY, 0), P(AX, AY, 0)) + seg(P(AX, -AY, 0), P(-AX, AY, 0)) + poly([[-AX, -AY], [AX, -AY], [AX, AY], [-AX, AY]].map(([x, y]) => P(x, y, 0))) }, g);

  const sp = REST.map((v) => spring(v)), ribs = [];
  // a half rib from pier k toward (tx, ty), rising to h over the capital
  const rib = (k, tx, ty, h, w) => {
    const [x, y] = PIERS[k], el = solid(g);
    ribs.push({ k, x, y, dx: tx - x, dy: ty - y, h, w, el, drawn: NaN });
  };
  const pier = (k) => {
    const [x, y] = PIERS[k], [bo, bi] = rings(x - 6.5, y - 6.5, x + 6.5, y + 6.5, 1.4, 1);
    put(solid(g), prism(P, front, bo, bi, 0, 4));
    put(solid(g), prism(P, front, disc(x, y, 5), disc(x, y, 4.2), 4, 6));
    put(solid(g), prism(P, front, disc(x, y, 3.7), null, 6, ZC - 5));
    const [co, ci] = rings(x - 5.6, y - 5.6, x + 5.6, y + 5.6, 1.4, 1);
    const el = solid(g);
    put(el, { sil: poly(hull(disc(x, y, 3.9).map((q) => P(q.u, q.v, ZC - 6)).concat(co.map((q) => P(q.u, q.v, ZC - 1)), co.map((q) => P(q.u, q.v, ZC + 1))))), crease: poly(ci.map((q) => P(q.u, q.v, ZC + 1))) });
  };
  const W = 1.9, V = 2.3;
  pier(0);
  rib(0, 0, -AY, HW, W); rib(0, -AX, 0, HW, W);
  pier(1); rib(1, 0, -AY, HW, W);
  pier(2); rib(2, -AX, 0, HW, W);
  rib(0, 0, 0, HD, V); rib(1, 0, 0, HD, V); rib(2, 0, 0, HD, V);
  pier(3); rib(3, 0, 0, HD, V);
  // the boss where the diagonals meet, over all four of them
  const boss = solid(g);
  put(boss, prism(P, front, disc(0, 0, 5.6, 40), disc(0, 0, 3.6, 40), ZC + HD - 3.5, ZC + HD + 2.5));
  rib(1, AX, 0, HW, W); rib(2, 0, AY, HW, W); rib(3, AX, 0, HW, W); rib(3, 0, AY, HW, W);

  function draw(r, t) {
    const len = Math.hypot(r.dx, r.dy), ux = r.dx / len, uy = r.dy / len, n = 26, m = Math.max(2, Math.ceil(n * t));
    const at = (f) => { const a = PHI * f; return [(len * (1 - Math.cos(a))) / (1 - Math.cos(PHI)), ZC + 1 + ((r.h - 1) * Math.sin(a)) / Math.sin(PHI)]; };
    const secs = [], outer = [];
    for (let i = 0; i <= m; i++) {
      const f = (t * i) / m, [s, z] = at(f), [s2, z2] = at(f + 0.01), l = Math.hypot(s2 - s, z2 - z), ts = (s2 - s) / l, tz = (z2 - z) / l;
      outer.push(0.5 * ts - 0.612 * tz * (ux + uy) > 0);
      // the four corners of the rib's section: across it (e) and through its depth (d)
      secs.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([e, d]) => {
        const q = s - tz * d * r.w, w = e * r.w * 0.85;
        return P(r.x + ux * q - uy * w, r.y + uy * q + ux * w, z + ts * d * r.w);
      }));
    }
    const lo = [], hi = [], mid = (c) => [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2];
    secs.forEach((c, i) => {
      const a = mid(secs[Math.max(0, i - 1)]), b = mid(secs[Math.min(m, i + 1)]), nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const sorted = [...c].sort((p, q) => p[0] * nx + p[1] * ny - (q[0] * nx + q[1] * ny));
      lo.push(sorted[0]); hi.push(sorted[3]);
    });
    // each end closes round the corner that stands farthest out along the rib
    const tip = (c, b) => { const p = mid(c), q = mid(b), v = [p[0] - q[0], p[1] - q[1]]; return c.reduce((a, k) => ((k[0] - a[0]) * v[0] + (k[1] - a[1]) * v[1] > 0 ? k : a)); };
    const end = tip(secs[m], secs[m - 1]), foot = tip(secs[0], secs[1]);
    // the crease is the long edge nearest the viewer: on the outer curve where that faces him, else on the inner
    const left = ux - uy > 0, runs = [[], []];
    secs.forEach((c, k) => { runs[outer[k] ? 0 : 1].push(c[outer[k] ? (left ? 0 : 3) : left ? 1 : 2]); });
    put(r.el, {
      sil: poly([foot, ...lo, end, ...hi.reverse()]),
      crease: runs.filter((c) => c.length > 1).map(open).join("") + (t < 0.97 ? poly(hull(secs[m])) : ""),
    });
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of sp) if (stepS(s, dt)) m = true;
    for (const r of ribs) {
      const t = clamp(sp[r.k].x, 0.08, 1);
      if (!(Math.abs(t - r.drawn) <= 5e-4)) { draw(r, t); r.drawn = t; }
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let lead = 0;
    if (over) {
      const d = PIERS.map(([x, y]) => Math.hypot(over[0] - x, over[1] - y));
      lead = d.indexOf(Math.min(...d));
      d.forEach((v, k) => { sp[k].t = k === lead ? 1 : clamp(1 - (v - 52) / reach, 0.16, 1); });
    } else REST.forEach((v, k) => { sp[k].t = v; });
    const all = sp.reduce((s, q) => s + q.t, 0) / 4;
    boss.sil.classList.toggle("hi", !over || all > 0.97);
    for (const r of ribs) r.el.sil.classList.toggle("hi", !!over && all <= 0.97 && r.k === lead && r.h === HD);
    read.textContent = over ? Math.round(all * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = [clamp(x, -EX, EX), clamp(y, -EY, EY)]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "ribvault",
  means: "A rib vault on four piers: ribs far from the pointer draw back to their piers, and mid-bay they all meet at the boss.",
  rules: [1, 3, 5, 8],
  range: [30, 46, 80],
  tour: [[130, 180], [230, 250], [206, 200], null],
  mount,
});
