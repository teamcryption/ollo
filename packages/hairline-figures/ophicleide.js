/**
 * Ophicleide: the upright keyed bass horn, a narrow pipe falling from a
 * looped crook into a U-bend and a wide conical pipe rising to an upturned
 * bell, with a column of large cup keys on the wide pipe. The pointer picks
 * a key by its height: that key swings open on its hinge and the keys beside
 * it open a little, staggered from it. At rest one key stands half open,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single column (serpent turned upright); the
 * pick is the key whose resting hinge is nearest the pointer's y on screen.
 */
const {
  Cam, fit, open, poly, proj, circ, tdone, tset, tval, tween, fillet,
  disposer, mk, pointer, register,
} = HL;

const N = 7, KZ = [24, 35, 46, 57, 68, 79, 90], HZ = [87, 98, 110, 123, 131, 147, 165], FAV = 4;
const Q = Math.SQRT1_2, W = (u, z) => [u * Q, -u * Q, z];

/** The centre line, as [u, z, radius]: down the narrow pipe, round the bend, up the wide one to the bell. */
function line() {
  const out = [];
  for (let z = 88; z > 20; z -= 4) out.push([-12, z, 2.2 + (88 - z) * 0.012]);
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; out.push([-2 + 10 * Math.cos(a), 20 + 10 * Math.sin(a), 3.1 + i * 0.05]); }
  for (let z = 22; z <= 112; z += 3) { const f = Math.max(0, (z - 92) / 20); out.push([8, z, 3.8 + (z - 22) * 0.02 + 10 * f * f * f]); }
  return out;
}

function tube(pts, rs) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    L.push([p[0] - (dy / n) * rs[i], p[1] + (dx / n) * rs[i]]); R.push([p[0] + (dy / n) * rs[i], p[1] - (dx / n) * rs[i]]);
  });
  return L.concat(R.reverse());
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 2.6;
  const C = Cam(45, 0.5, S);
  fit(C, [W(-36, 104), W(-14, 6), W(26, 6), W(30, 114), W(-14, 114)], 200, 162);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the crook: a thin pipe looping up and over from the narrow end to the mouthpiece
  const crook = [[-12, 88], [-12, 96], [-16, 102], [-24, 104], [-31, 101], [-35, 96]].map(([u, z]) => P(...W(u, z)));
  mk("path", { class: "nf sil", d: open(crook) }, g);
  const mp = crook[crook.length - 1];
  mk("ellipse", { class: "", cx: mp[0], cy: mp[1] + 2, rx: 2.4, ry: 3.4 }, g);

  const cl = line(), pts = cl.map(([u, z]) => P(...W(u, z))), rs = cl.map((c) => c[2] * S);
  const out = tube(pts, rs);
  mk("path", { class: "sil", d: poly(fillet(out, out.map(() => 1))) }, g);
  // a guard ring round the bend and two ferrules on the wide pipe
  const band = (u, z, r) => { const a = P(...W(u - r, z)), b = P(...W(u + r, z)); return `M${a[0]},${a[1]}L${b[0]},${b[1]}`; };
  mk("path", { class: "nf lo", d: band(8, 30, 4) + band(8, 98, 6.2) + band(-12, 30, 2.9) }, g);
  // the bell's mouth: a level circle across the top of the wide pipe
  const top = cl[cl.length - 1];
  mk("path", { class: "", d: poly(circ(top[2], 40).map((q) => P(top[0] * Q + q.u, -top[0] * Q + q.v, top[1]))) }, g);

  const keys = KZ.map((z, k) => {
    const r = 3.8 + (z - 22) * 0.02, h = P(...W(8 + r, z + 5)), hole = P(...W(8 + r, z));
    mk("ellipse", { class: "nf lo", cx: hole[0], cy: hole[1], rx: 1.2, ry: 3 }, g);
    const stem = mk("path", { class: "nf lo" }, g), pad = mk("ellipse", { class: "", rx: 2.4, ry: 6.6 }, g);
    return { k, h, stem, pad, o: tween(rest(k)), last: "" };
  });
  function rest(k) { return k === FAV ? 30 : [4, 0, 9, 0, 0, 3, 0][k]; }

  function draw(key, o) {
    const s = o.toFixed(2);
    if (s === key.last) return;
    key.last = s;
    const a = (o * Math.PI) / 180, [hx, hy] = key.h, cx = hx + 6.6 * Math.sin(a), cy = hy + 6.6 * Math.cos(a);
    key.pad.setAttribute("cx", cx); key.pad.setAttribute("cy", cy);
    key.pad.setAttribute("transform", `rotate(${-o} ${cx} ${cy})`);
    key.stem.setAttribute("d", `M${hx},${hy - 1}L${hx + 9},${hy - 4}`);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const key of keys) { draw(key, tval(key.o, now)); if (!tdone(key.o, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    keys.forEach((key, k) => { const d = Math.abs(key.h[1] + 4 - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 12 && Math.abs(keys[best].h[0] - sx) < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    keys.forEach((key, k) => {
      const d = Math.abs(k - a);
      const o = a < 0 ? rest(k) : d === 0 ? 80 : d === 1 ? 32 : d === 2 ? 8 : 0;
      tset(key.o, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      key.pad.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : HZ[a] + " Hz";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ophicleide",
  means: "An ophicleide, the upright keyed bass horn: the cup key under the pointer swings open and its neighbours open a little after it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[229, 183], [229, 133], [229, 83], null],
  mount,
});
