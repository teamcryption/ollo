/**
 * Capsule hotel: two levels of sleeping pods let into a thick wall, a ladder
 * between each pair of columns, lockers on the side wall and a bench and a
 * suitcase in the aisle. The pods' blinds roll up toward the pointer, the
 * nearest all the way, showing the bed and its lamp. At rest the blinds hang
 * at uneven heights, one pod bright. The slider is how far the gesture spreads.
 *
 * The pattern: a falloff over a grid on a wall, one spring per blind.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 152, D = 57, H = 82, BK = 24, FAV = 4, PW = 40, PH = 31;
const PODS = [45, 6].flatMap((z) => [4, 56, 108].map((x) => [x, z]));
const REST = [0.12, 0.5, 0, 0.28, 0.82, 0.1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.64);
  fit(C, [[-4, D, -4], [W, -BK, -4], [W, D, -4], [-4, -BK, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 5).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 5).map((q) => P(x, q.u, q.v)));

  // the slab, the thick pod wall and the thin side wall
  box(-4, -BK, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: poly(fillet([P(-4, -BK, H), P(W, -BK, H), P(W, -BK, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-4, D, 0), P(-4, D, H)], Array(8).fill(2.2), 3)),
    crease: open([P(W - 1, -1, H), P(-1, -1, H), P(-1, D - 1, H)]) + seg(P(0, 0, 0), P(0, 0, H - 1)),
  });
  // the lockers
  box(0, 10, 11, 53.4, 0, 46, 1.4);
  for (let k = 0; k < 3; k++) for (const z of [3, 24]) {
    line(fx(11, 12 + k * 13.5, z, 24.4 + k * 13.5, z + 19.4, 1), "");
    line(seg(P(11, 22 + k * 13.5, z + 8), P(11, 22 + k * 13.5, z + 12)));
  }

  const pods = PODS.map(([x, z], k) => {
    const grp = mk("g", {}, g), x1 = x + PW, z1 = z + PH, d = 9, h = z + 0.816 * d;
    const frame = line(fy(0, x - 2, z - 2, x1 + 2, z1 + 2, 5), "sil", grp);
    line(fy(0, x, z, x1, z1, 3.4), "", grp);
    // inside: the far wall's edge, the mattress, a pillow, a folded cover and the lamp
    line(open([P(x + d, 0, z1), P(x + d, 0, h + 4), P(x1, 0, h + 4)]), "nf lo", grp);
    line(seg(P(x, 0, z + 4), P(x1, 0, z + 4)) + seg(P(x, 0, z + 4), P(x + d, 0, h + 4)), "nf lo", grp);
    line(poly(hull(ringAt(P, rrect(x + 3, -7.6, x + 13, -1, 2.4, 8), z + 4).concat(ringAt(P, rrect(x + 3, -7.6, x + 13, -1, 2.4, 8), z + 6.6)))), "", grp);
    line(seg(P(x + 22, 0, z + 4), P(x + 22, -d, z + 4)) + seg(P(x + 25, 0, z + 4), P(x + 25, -d, z + 4)), "nf lo", grp);
    place(mk("circle", { r: 2.2, class: "dot m" }, grp), P(x + d + 6, 0, z1 - 6));
    const sheet = line("", "", grp), slats = line("", "nf lo", grp), bar = line("", "", grp), roll = line("", "", grp);
    return { x, z, x1, z1, frame, sheet, slats, bar, roll, at: P(x + PW / 2, 0, z + PH / 2), a: spring(REST[k]), last: NaN };
  });

  // two ladders leaning on the wall
  const rod = (a, b, r) => { const e = (c) => circ(r, 10).map((q) => [c[0] + q.u, c[1] + q.v]); return poly(hull(e(a).concat(e(b)))); };
  for (const x of [50, 102]) {
    const at = (u, t) => P(x + u, 8 - 7 * t, 76 * t);
    for (let k = 1; k < 8; k++) line(rod(at(-4, k / 8), at(4, k / 8), 0.9), "");
    for (const u of [-4, 4]) line(rod(at(u, 0.02), at(u, 1), 1.5), "");
  }
  // slippers, the bench and the suitcase
  for (const x of [18, 124]) for (const u of [0, 7]) line(poly(hull(ringAt(P, rrect(x + u, 14, x + u + 4.4, 24, 2.2, 5), 0).concat(ringAt(P, rrect(x + u, 14, x + u + 4.4, 24, 2.2, 5), 1.6)))), "") , line(open([P(x + u, 18, 1.6), P(x + u + 4.4, 18, 1.6)]));
  box(42, 33, 47, 47, 0, 9); box(81, 33, 86, 47, 0, 9);
  box(38, 31, 90, 49, 9, 13, 2.4, 1.2);
  box(44, 35, 58, 45, 13, 16, 1.4); box(44.6, 35.4, 57.4, 44.6, 16, 19, 1.4);
  for (const [x, y] of [[110, 38], [125, 38]]) box(x, y, x + 2, y + 6, 0, 2, 0.6, 0.3);
  line(open([P(113, 41, 28), P(113, 41, 37), P(124, 41, 37), P(124, 41, 28)]), "nf sil");
  box(108, 36, 129, 46, 2, 29, 2.4, 1);
  for (const x of [113, 118.5, 124]) line(seg(P(x, 46, 6), P(x, 46, 26)));

  function draw(o, t) {
    const zb = lerp(o.z + 0.6, o.z1 - 3, t), top = o.z1, r = 1.4 + 1.8 * t;
    o.sheet.setAttribute("d", fy(0, o.x + 0.4, zb, o.x1 - 0.4, top, 1));
    let s = "";
    for (let z = zb + 4.2; z < top - 3; z += 4) s += seg(P(o.x + 1, 0, z), P(o.x1 - 1, 0, z));
    o.slats.setAttribute("d", s);
    o.bar.setAttribute("d", poly(hull(ringAt(P, rrect(o.x + 0.4, 0, o.x1 - 0.4, 1, 0.4, 2), zb).concat(ringAt(P, rrect(o.x + 0.4, 0, o.x1 - 0.4, 1, 0.4, 2), zb + 1.6)))));
    o.roll.setAttribute("d", rod(P(o.x + 1.6, 1, top - r * 0.6), P(o.x1 - 1.6, 1, top - r * 0.6), r * 1.5));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const o of pods) { if (stepS(o.a, dt)) m = true; if (o.a.x !== o.last) draw(o, clamp((o.last = o.a.x), 0, 1)); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const far = (o) => Math.hypot(p[0] - o.at[0], p[1] - o.at[1]);
    let act = -1;
    if (p) pods.forEach((o, k) => { if (act < 0 || far(o) < far(pods[act])) act = k; });
    // the chosen blind lifts with the hand: the pointer's height in its opening
    const up = p && clamp(0.94 + (0.7 * (pods[act].at[1] - p[1])) / (PH * 1.5), 0.45, 1);
    pods.forEach((o, k) => {
      o.a.t = !p ? REST[k] : k === act ? up : clamp(1.3 - far(o) / reach, 0, 0.85);
      o.frame.classList.toggle("hi", k === (p ? act : FAV));
    });
    read.textContent = p ? Math.round(pods[act].a.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "capsulehotel",
  means: "Two levels of sleeping pods with ladders: the blinds roll up toward the pointer, the nearest all the way.",
  rules: [1, 3, 5, 8],
  range: [70, 160, 240],
  tour: [[162, 106], [222, 125], [284, 204], null],
  mount,
});
