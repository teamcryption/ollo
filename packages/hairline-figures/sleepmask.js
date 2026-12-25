/**
 * Bedtime: a bedside table with a drawer, a reading lamp whose light falls on
 * the top in dashed rays, an open book and a sleep mask waiting beside it.
 * The pointer is the evening: moving along the table the book's cover swings
 * shut and the lamp's light draws in, on one spring. At rest the book lies
 * half open under a lit lamp, its shade bright. The slider is the light's
 * reach.
 *
 * The pattern: a continuous answer (one spring); the hit is on the fixed
 * plane of the table top.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TZ = 30, BX0 = 22, BX1 = 40, HY = 16, BW = 10, BT = 2.6, REST = 0.35, LX = 11, LY = 10;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [56, 0, 0], [56, 34, 0], [0, 34, 0], [LX, LY, 60], [BX0, HY, TZ + BW + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };

  // the table: legs, a drawer body with its pull, the top
  for (const [x, y] of [[3, 3], [49, 3], [3, 27], [49, 27]]) box(g, x, y, x + 4, y + 4, 0, 10, 1.2, 0.5);
  const body = box(g, 1, 1, 55, 33, 10, TZ - 2, 2, 0.8);
  mk("path", { class: "nf lo", d: poly([P(8, 33, 13), P(48, 33, 13), P(48, 33, 25), P(8, 33, 25)]) + seg(P(24, 33.6, 19), P(32, 33.6, 19)) }, body.g);
  box(g, 0, 0, 56, 34, TZ - 2, TZ, 2.5, 1);
  // the light: dashed rays under the shade
  const rays = mk("path", { class: "nf dash" }, g);
  // the lamp: base, stem, a tapered shade
  put(solid(g), prism(P, front, disc(LX, LY, 6), disc(LX, LY, 5), TZ, TZ + 2));
  put(solid(g), prism(P, front, disc(LX, LY, 1, 12), null, TZ + 2, 48));
  const shade = solid(g);
  shade.sil.setAttribute("d", poly(hull(ringAt(P, disc(LX, LY, 11), 46).concat(ringAt(P, disc(LX, LY, 6.5), 60)))));
  shade.cr.setAttribute("d", poly(ringAt(P, disc(LX, LY, 5.6), 60)));
  // the book: the left half lies still, the right half turns about the spine
  box(g, BX0, HY - BW, BX1, HY, TZ, TZ + BT, 1, 0.4);
  const cover = mk("path", { class: "sil" }, g), leaf = mk("path", { class: "nf lo" }, g);
  // the sleep mask, with its strap
  const mask = box(g, 42, 21, 54, 30, TZ, TZ + 1.2, 3.5, 1);
  mk("path", { class: "nf lo", d: seg(P(48, 21.5, TZ + 1.2), P(48, 29.5, TZ + 1.2)) }, mask.g);

  const sp = spring(REST);
  let last = NaN;
  function draw(t) {
    if (Math.abs(t - last) < 1e-4) return;
    last = t;
    const f = t * Math.PI, c = Math.cos(f), s = Math.sin(f), hz = TZ + BT;
    const at = (x, u, w) => P(x, HY + u * c - w * s, hz + u * s + w * c);
    const pts = [];
    for (const x of [BX0, BX1]) for (const u of [0, BW]) for (const w of [-BT, 0]) pts.push(at(x, u, w));
    cover.setAttribute("d", poly(hull(pts)));
    leaf.setAttribute("d", seg(at(BX0 + 1, 1, -BT / 2), at(BX0 + 1, BW - 1, -BT / 2)) + seg(at((BX0 + BX1) / 2, 1, 0), at((BX0 + BX1) / 2, BW - 1, 0)));
    const b = 1 - t, len = (0.4 + 0.6 * reach) * b;
    let d = "";
    if (len > 0.03) for (let k = 0; k < 7; k++) {
      const a = Math.PI / 4 + (k / 6 - 0.5) * 2.4, ca = Math.cos(a), sa = Math.sin(a);
      d += seg(P(LX + 10 * ca, LY + 10 * sa, 45), P(LX + (10 + 18 * len) * ca, LY + (10 + 18 * len) * sa, 45 - 15 * len));
    }
    rays.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -6 || x > 62 || y < -6 || y > 40) return leave();
    const t = clamp((x + 2) / 58, 0, 1);
    sp.t = t;
    shade.sil.classList.remove("hi");
    cover.classList.add("hi");
    read.textContent = Math.round((1 - t) * 100) + "%";
    B.wake();
  }
  function leave() {
    sp.t = REST;
    shade.sil.classList.add("hi");
    cover.classList.remove("hi");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "sleepmask",
  means: "Bedtime on a bedside table: along the table the open book closes and the lamp's light draws in, a sleep mask waiting beside.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[130, 148], [185, 162], [239, 183], null],
  mount,
});
