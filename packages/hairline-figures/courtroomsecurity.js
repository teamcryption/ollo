/**
 * Bag scanner: an x-ray tunnel over a conveyor belt on two legs, a lead
 * curtain in its mouth and an operator screen on its back, with four bags on
 * the belt: a backpack, an upright case, a flat briefcase and a tote. The
 * pointer picks a bag along the belt: it lifts off for a check, its
 * neighbours hop a little after it. At rest one bag is bright. The slider is
 * the stagger.
 */
const { Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const BT = 16, LIFT = 14, FAV = 2;
// x0, y0, w (along the belt), d, h, corner radius, handle: 0 none, 1 arch, 2 two loops
const BAGS = [[3, 4, 11, 12, 12, 5, 0], [19, 6, 14, 8, 17, 2, 1], [75, 3, 15, 14, 6, 1.5, 1], [94, 5, 12, 10, 13, 2.5, 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, -4, 0], [110, 24, 0], [110, -4, 0], [0, 24, 0], [52, -4, 58], [12, 12, BT + 17 + LIFT]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g); const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  block(3, 2, 11, 18, 0, BT - 4, 1.5, 0.6);
  block(99, 2, 107, 18, 0, BT - 4, 1.5, 0.6);
  const belt = block(0, 0, 110, 20, BT - 5, BT, 2.5, 1);
  let rl = "";
  for (let x = 6; x < 108; x += 6) rl += seg(P(x, 2, BT), P(x, 18, BT));
  mk("path", { class: "nf lo", d: rl }, belt.g);

  const mkBag = (k) => { const s = solid(g); return { k, s, extra: mk("path", { class: "nf lo" }, s.g), z: tween(0), last: NaN }; };
  const bags = [mkBag(0), mkBag(1)];
  // the tunnel: housing, its mouth with the curtain strips, the screen on its back
  const scr = block(50, -4, 64, -2, 44, 58, 1, 0.5);
  mk("path", { class: "nf lo", d: seg(P(57, -3, 40), P(57, -3, 44)) }, scr.g);
  const tun = block(38, -4, 72, 24, BT - 6, 44, 5, 1.6);
  const M = (y, z) => P(72, y, z);
  let mouth = poly([M(1, BT), M(19, BT), M(19, 34), M(1, 34)]);
  for (let y = 3; y < 19; y += 2.6) mouth += seg(M(y, 34), M(y, BT + 1));
  mouth += seg(P(40, 24, 38), P(70, 24, 38));
  mk("path", { class: "nf lo", d: mouth }, tun.g);
  bags.push(mkBag(2), mkBag(3));

  function draw(b, lift) {
    if (lift === b.last) return;
    b.last = lift;
    const [x0, y0, w, dd, h, r, hd] = BAGS[b.k], z0 = BT + lift, z1 = z0 + h;
    const [ri, ii] = rings(x0, y0, x0 + w, y0 + dd, r, Math.min(1, r * 0.4));
    put(b.s, prism(P, front, ri, ii, z0, z1));
    const cy = y0 + dd / 2, cx = x0 + w / 2;
    const arch = (ax, ay, half, hgt, alongX) => open(Array.from({ length: 9 }, (_, i) => {
      const t = Math.PI * i / 8, u = -Math.cos(t) * half, zz = z1 + Math.sin(t) * hgt;
      return alongX ? P(ax + u, ay, zz) : P(ax, ay + u, zz);
    }));
    let d = "";
    if (b.k === 0) d = seg(P(x0 + w, y0 + 3, z0 + 3), P(x0 + w, y0 + dd - 3, z0 + 3)) + poly([P(x0 + w, y0 + 3, z0 + 3), P(x0 + w, y0 + dd - 3, z0 + 3), P(x0 + w, y0 + dd - 3, z0 + 8), P(x0 + w, y0 + 3, z0 + 8)]);
    if (hd === 1) d = arch(cx, cy, 3, 3, true) + seg(P(x0 + 1, y0 + dd, z0 + h / 2), P(x0 + w - 1, y0 + dd, z0 + h / 2));
    if (hd === 2) d = arch(cx, y0 + 2, 3, 5, true) + arch(cx, y0 + dd - 2, 3, 5, true);
    b.extra.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bags) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the bag whose resting middle is nearest the pointer's x on screen
  const mids = BAGS.map(([x0, y0, w, dd, h]) => P(x0 + w / 2, y0 + dd / 2, BT + h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 18;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd && Math.abs(m[1] - sy) < 40) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bags.forEach((b) => {
      const d = Math.abs(b.k - a);
      tset(b.z, a < 0 ? 0 : d === 0 ? LIFT : d === 1 ? 4 : 1, now, from < 0 ? 0 : Math.abs(b.k - from) * stag);
      b.s.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bag " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "courtroomsecurity",
  means: "An x-ray bag scanner with four bags on its belt: the bag under the pointer lifts off, its neighbours hop after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 124], [247, 184], [278, 190], null],
  mount,
});
