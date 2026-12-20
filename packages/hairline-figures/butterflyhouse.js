/**
 * Butterfly house: a glass dome on a low round wall, with a porch, a path
 * curving in between beds of broad leaves and tall flowers, and five
 * butterflies folded on the blooms. The butterfly nearest the pointer rises
 * and opens its wings flat, and the rest open less the farther off they are,
 * staggered from it. At rest one is half open, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a field, hinged; the pick is the nearest
 * resting place, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 68, H = 112, WZ = 9, FAV = 2;
// where each sits, its bloom's height, its size, and how open it rests
const SPOTS = [[-40, 8, 32, 0.95, 0.12], [10, -40, 30, 1, 0.3], [-6, -6, 38, 1.15, 0.62], [40, -4, 19, 0.95, 0.2], [-14, 34, 18, 0.95, 0.08]];
const WING = [[[7, 0.6], [15, 9], [14, 17], [6, 17.5], [1, 8], [0, 0.6]], [[0, 0.6], [0, 7], [-4, 13], [-11, 12], [-12, 5], [-6, 0.6]]];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[R, -R, 0], [-R, R, 0], [0, 0, H + 24], [R * 0.75, R * 0.75, -4], [0, 94, -4], [94, 0, -4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { class: cls, d }, p);
  const can = (x, y, r, z0, z1, b = 0.8, n = 40) => put(solid(g), prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1));

  can(0, 0, R + 10, -4, 0, 2, 72);
  can(0, 0, R, 0, WZ, 1.6, 72);
  // the floor sunk inside the wall, the path curving across it
  line(poly(ringAt(P, disc(0, 0, R - 5, 72), WZ)), "");
  const way = (o) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return P(o + 22 * Math.sin(t * 2.2), lerp(R - 6, 6, t) + o * 0.5 * t, WZ); });
  line(open(way(-8)) + open(way(8)));
  can(38, 34, 11, WZ, WZ + 1.5, 1);

  // a bed: arching leaves fanned about a foot, the far ones first
  function leaf(x, y, a, len, up) {
    const c = Math.cos(a), s = Math.sin(a), l = [], r = [], m = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, d = len * t, z = WZ + up * Math.sin(t * 2.2), w = len * 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.8;
      l.push(P(x + c * d - s * w, y + s * d + c * w, z)); r.unshift(P(x + c * d + s * w, y + s * d - c * w, z)); m.push(P(x + c * d, y + s * d, z));
    }
    line(poly([...l, ...r.slice(1)]), "");
    line(open(m.slice(0, 11)));
  }
  function plant(x, y, n, len, up, o = 0) {
    Array.from({ length: n }, (_, i) => o + (i / n) * Math.PI * 2).sort((a, b) => Math.cos(a) + Math.sin(a) - Math.cos(b) - Math.sin(b)).forEach((a) => leaf(x, y, a, len, up));
  }
  // a flower: a stem and a wide bloom with a ring of petals
  function bloom(x, y, z, s) {
    line(poly(hull([...ringAt(P, disc(x, y, 0.8, 10), WZ), ...ringAt(P, disc(x, y, 0.8, 10), z - 2)])), "");
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI * 1.25; line(poly(ringAt(P, disc(x + 5 * s * Math.cos(a), y + 5 * s * Math.sin(a), 3.2 * s, 16), z - 1)), ""); }
    line(poly(ringAt(P, disc(x, y, 3 * s, 16), z)), "");
  }
  const order = SPOTS.map((_, k) => k).sort((a, b) => SPOTS[a][0] + SPOTS[a][1] - SPOTS[b][0] - SPOTS[b][1]);
  for (const k of order) { const [x, y, z, s] = SPOTS[k]; plant(x, y, 6, 17, [17, 15, 12, 12, 13][k], k * 0.5); bloom(x, y, z, s); }


  const flies = order.map((k) => { const p = mk("g", {}, g); return { k, w: [0, 1, 2, 3].map(() => line("", "", p)), b: line("", "", p), f: line("", "nf", p), t: tween(SPOTS[k][4]), last: NaN }; });

  // the glass over it all: ribs, one hoop, the rim of the dome, a lantern
  const at = (a, t) => P(R * Math.cos(a) * Math.cos(t), R * Math.sin(a) * Math.cos(t), WZ + H * Math.sin(t) * 0.92);
  const arc = (f, n = 40) => open(Array.from({ length: n + 1 }, (_, i) => f(i / n)));
  let d = "";
  for (let i = 0; i < 7; i++) { const a = rad(-45 + i * 30); d += arc((u) => at(a, u * 1.45)); }
  line(d);
  line(arc((u) => at(rad(-62 + u * 214), 0.62), 60));
  const cloud = [];
  for (let i = 0; i <= 14; i++) for (let j = 0; j < 48; j++) cloud.push(at((j / 48) * Math.PI * 2, (i / 14) * 1.5));
  line(poly(hull(cloud)), "nf sil");
  const zt = WZ + H * 0.92;
  can(0, 0, 9, zt - 1, zt + 6, 1);
  line(poly(hull([...ringAt(P, disc(0, 0, 11), zt + 6), ...ringAt(P, disc(0, 0, 1.2), zt + 14)])), "sil");

  // the porch at the front: an arch run out from the wall, its glass door in it
  const arch = (y, w, h) => { const p = [P(-w, y, 0)]; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); p.push(P(w * Math.cos(a), y, h + w * Math.sin(a))); } return [...p, P(w, y, 0)]; };
  line(poly(hull([...arch(R - 8, 14, 20), ...arch(R + 7, 14, 20)])), "sil");
  line(poly(arch(R + 7, 10.5, 20)), "");
  line(seg(P(0, R + 7, 0), P(0, R + 7, 30.5)) + seg(P(-10.5, R + 7, 20), P(10.5, R + 7, 20)));

  function draw(f, t) {
    if (t === f.last) return;
    f.last = t;
    const [x, y, z, s] = SPOTS[f.k], c = Math.max(0, t), th = rad(lerp(84, 8, Math.min(1, c))), lift = 13 * c * c, q = Math.SQRT1_2;
    // along the body (away and up), and across it for either wing
    const at3 = (a, o, side) => { const h = o * Math.cos(th) * side, up = o * Math.sin(th); return P(x - a * 0.78 * q * s + (h + up * 0.5) * q * s, y - a * 0.78 * q * s + (-h + up * 0.5) * q * s, z + 5 + lift + (a * 0.62 + up * 0.78) * s); };
    [-1, 1].forEach((side, i) => WING.slice().reverse().forEach((w, j) => {
      f.w[i * 2 + j].setAttribute("d", poly(fillet(w.map(([a, o]) => at3(a * 1.15, o * 1.15, side)), w.map(() => 5), 5)));
    }));
    const body = [[8, 1], [-9, 1], [-9, -1], [8, -1]].map(([a, o]) => { const p = at3(a, 0, 1); return [p[0] + o * 1.5 * s, p[1]]; });
    f.b.setAttribute("d", poly(fillet(body, [1.4, 1.4, 1.4, 1.4])));
    const h = at3(8, 0, 1);
    f.f.setAttribute("d", open([h, [h[0] - 2.5, h[1] - 5], [h[0] - 5, h[1] - 7.5]]) + open([h, [h[0] + 2.5, h[1] - 5], [h[0] + 5, h[1] - 7.5]]));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of flies) { draw(f, tval(f.t, now)); if (!tdone(f.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = SPOTS.map(([x, y, z]) => P(x, y, z + 8));
  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    for (const f of flies) {
      const e = a < 0 ? 0 : Math.hypot(mids[a][0] - mids[f.k][0], mids[a][1] - mids[f.k][1]);
      tset(f.t, a < 0 ? SPOTS[f.k][4] : f.k === a ? 1.15 : Math.max(0.55, 0.95 - e / 320), now, (e / 45) * stag);
      for (const w of f.w) w.classList.toggle("hi", f.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "164°";
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, {
    move: ([x, y]) => { const e = mids.map((m) => Math.hypot(m[0] - x, m[1] - y)), m = Math.min(...e); choose(m < 95 ? e.indexOf(m) : -1); },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "butterflyhouse",
  means: "A glass butterfly house: the butterfly nearest the pointer rises from its flower and opens its wings, and the others follow.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 155], [254, 213], [142, 152], null],
  mount,
});
