/**
 * Data encryption: a padlock cube standing over a belt, its shackle up and
 * a keyhole on its face. Three data blocks, striped in neat rows, wait on
 * the belt before it; three come out after it scrambled, each split into two
 * halves knocked out of line. The pointer picks a block along the belt: it
 * lifts, bright, and its neighbours lift less, staggered from it. At rest
 * the first scrambled block is bright, half out of the lock. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the blocks' resting middles.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-36, -27, -18, 12, 21, 30], BW = 7, Y0 = 3.5, Z0 = 2, BH = 7, LIFT = 12;
const REST = [0, 1.5, 0, 3, 0.8, 0], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-44, -6, 0], [44, 20, 0], [44, -6, 0], [-44, 20, 0], [0, 7, 32], [-36, 7, Z0 + BH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // the base and the belt with its roller lines
  box(g, -44, -6, 44, 20, -3, 0, 6, 1.4);
  const belt = box(g, -41, 1, 41, 13, 0, Z0, 4, 1);
  let rl = "";
  for (let x = -34; x <= 36; x += 10) if (Math.abs(x) > 10) rl += seg(P(x, 13, 0.4), P(x, 13, Z0 - 0.4));
  mk("path", { class: "nf lo", d: rl }, belt.g);

  const blocks = XS.map((x, k) => ({ k, x, grp: mk("g", {}, g), z: tween(REST[k]), last: NaN }));
  // the lock: drawn after the three blocks that sit farther along x
  const lockG = mk("g", {}, g);
  blocks[2].grp.after(lockG);
  const band = (y, R0, R1) => {
    const o = [], n = 14;
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; o.push(P(R0 * Math.cos(a), y, 25 + R0 * Math.sin(a))); }
    o.push(P(-R0, y, 20)); o.push(P(-R1, y, 20));
    for (let i = n; i >= 0; i--) { const a = Math.PI * i / n; o.push(P(R1 * Math.cos(a), y, 25 + R1 * Math.sin(a))); }
    o.push(P(R1, y, 20)); o.push(P(R0, y, 20));
    return poly(o);
  };
  const lock = box(lockG, -9, -2, 9, 16, 0, 20, 3.5, 1.3);
  mk("path", { class: "lo", d: band(5.6, 7, 4.4) }, lockG);
  mk("path", { class: "sil", d: band(8.4, 7, 4.4) }, lockG);
  const kh = circ(2, 12).map((q) => P(q.u, 16, 12 + q.v));
  mk("path", { class: "nf lo", d: poly(kh) + seg(P(0, 16, 10), P(0, 16, 6)) + poly([P(9, 2, Z0), P(9, 2, 10.5), P(9, 12, 10.5), P(9, 12, Z0)]) }, lock.g);

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    b.grp.replaceChildren();
    const z = Z0 + h, x = b.x;
    if (b.k < 3) {
      const s = box(b.grp, x, Y0, x + BW, Y0 + BW, z, z + BH, 1.6, 0.7);
      let d = "";
      for (const dz of [2.3, 4.7]) d += seg(P(x + 1.2, Y0 + BW, z + dz), P(x + BW - 1.2, Y0 + BW, z + dz));
      mk("path", { class: "nf lo", d }, s.g);
      b.sil = s.sil;
    } else {
      const lo = box(b.grp, x - 1, Y0 + 1.4, x + BW - 1, Y0 + BW + 1.4, z, z + BH / 2, 1.4, 0.6);
      const up = box(b.grp, x + 1.4, Y0 - 1.2, x + BW + 1.4, Y0 + BW - 1.2, z + BH / 2, z + BH, 1.4, 0.6);
      mk("path", { class: "nf lo", d: seg(P(x + 2.6, Y0 + BW - 1.2, z + BH * 0.75), P(x + 5.2, Y0 + BW - 1.2, z + BH * 0.75)) }, up.g);
      b.sil = [lo.sil, up.sil];
    }
    paint(b);
  }
  let act = -2;
  const paint = (b) => [].concat(b.sil).forEach((s) => s.classList.toggle("hi", b.k === (act < 0 ? FAV : act)));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    blocks.forEach((b) => { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed plane through the resting blocks, the nearest block along x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z0 + BH / 2);
    if (y < -4 || y > 18) return -1;
    let best = -1, bd = 7;
    XS.forEach((c, k) => { const d = Math.abs(x - c - BW / 2); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    blocks.forEach((b, k) => {
      const h = a < 0 ? REST[k] : clamp(LIFT - 4 * Math.abs(k - a), 0, LIFT);
      tset(b.z, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      if (b.sil) paint(b);
    });
    read.textContent = a < 0 ? "rest" : "block " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "dataencryption",
  means: "Data through a padlock: neat blocks go in, scrambled ones come out; the block under the pointer lifts, its neighbours after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[142, 138], [236, 185], [279, 197], null],
  mount,
});
