/**
 * Teatime: a three-tier cake stand on a round tea table, sandwiches and
 * tarts on the wide bottom plate, scones in the middle, cupcakes on top, a
 * looped handle on the rod, and a teapot and cup beside it. The pointer's
 * place across the table turns the tiers on a spring, each tier a different
 * amount, so the stand fans round. At rest it stands square, the middle
 * plate bright. The slider is how quickly the tiers follow.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); paint
 * order inside a tier is re-sorted as its pieces pass round the rod.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TIERS = [{ z: 14, R: 34, n: 6, r: 25, f: 0.7 }, { z: 42, R: 26, n: 5, r: 17, f: 1 }, { z: 68, R: 18, n: 4, r: 10, f: 1.4 }];
const TOPZ = 90, TX = 36, TY = 36;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-58, -48, 0], [66, 76, 0], [-58, 76, 0], [66, -48, 0], [0, 0, TOPZ + 12], [TX + 22, TY, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(4, 14, 62, 64), disc(4, 14, 60, 64), -4, 0));
  const dome = (x, y, z, r, h) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, disc(x, y, r * Math.cos(t) + 0.4, 16), z + h * Math.sin(t))); }
    return poly(hull(pts));
  };
  // the pieces, by tier: sandwich blocks and tarts, scones, cupcakes
  const shape = (k, j, x, y, z) => {
    if (k === 0 && j % 2 === 0) return { sil: poly(hull(ringAt(P, disc(x, y, 5.6, 4), z).concat(ringAt(P, disc(x, y, 5.6, 4), z + 4.5)))), crease: poly(ringAt(P, disc(x, y, 4.6, 4), z + 4.5)) };
    if (k === 0) return prism(P, front, disc(x, y, 4.6, 18), disc(x, y, 3.5, 18), z, z + 3);
    if (k === 1) return { sil: dome(x, y, z, 6, 6), crease: open(ringAt(P, disc(x, y, 6, 18), z + 2).filter((_, i) => i > 2 && i < 11)) };
    return { sil: poly(hull(ringAt(P, disc(x, y, 3.2, 14), z).concat(ringAt(P, disc(x, y, 4.4, 14), z + 4)))) + dome(x, y, z + 4, 4.6, 4), crease: "" };
  };

  // the stand: foot, then each tier's plate, far pieces, rod, near pieces
  put(solid(g), prism(P, front, disc(0, 0, 9, 32), disc(0, 0, 7.8, 32), 0, 2));
  put(solid(g), prism(P, front, disc(0, 0, 1.5, 12), null, 2, TIERS[0].z));
  const tiers = TIERS.map((t, k) => {
    const plate = solid(g);
    put(plate, prism(P, front, disc(0, 0, t.R, 56), disc(0, 0, t.R - 2.4, 56), t.z, t.z + 1.8));
    const farG = mk("g", {}, g);
    put(solid(g), prism(P, front, disc(0, 0, 1.5, 12), null, t.z + 1.8, k < 2 ? TIERS[k + 1].z : TOPZ));
    const nearG = mk("g", {}, g);
    const items = [];
    for (let j = 0; j < t.n; j++) items.push({ j, a0: (j / t.n) * Math.PI * 2 + k * 0.4, s: solid(farG) });
    return { ...t, k, plate, farG, nearG, items };
  });
  // the handle: a ball and a loop
  put(solid(g), prism(P, front, disc(0, 0, 2.6, 16), disc(0, 0, 1.6, 16), TOPZ, TOPZ + 3));
  const loop = [];
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI; loop.push(P(5 * Math.cos(a) * 0.7, 5 * Math.cos(a) * 0.7, TOPZ + 3 + 7 * Math.sin(a))); }
  mk("path", { class: "nf sil", d: open(loop) }, g);
  tiers[1].plate.sil.classList.add("hi");

  // the teapot: handle, body, lid, spout; then the cup on its saucer
  const hp = [];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; hp.push(P(TX - 12 - 7 * Math.cos(a), TY, 11 - 6 * Math.sin(a))); }
  mk("path", { class: "nf sil", d: open(hp) }, g);
  const pot = solid(g), body = [];
  for (const [r, z] of [[9, 1], [13, 7], [12.5, 13], [8, 18]]) body.push(...ringAt(P, disc(TX, TY, r, 28), z));
  pot.sil.setAttribute("d", poly(hull(body)));
  pot.cr.setAttribute("d", open(ringAt(P, disc(TX, TY, 8, 28), 18).filter((_, i) => i < 15)));
  put(solid(g), prism(P, front, disc(TX, TY, 2, 12), null, 18, 21.5));
  mk("path", { d: poly(hull(ringAt(P, disc(TX + 11, TY, 3, 12), 6).concat(ringAt(P, disc(TX + 22, TY, 1.4, 12), 19)))) }, g);
  put(solid(g), prism(P, front, disc(2, 56, 9, 32), disc(2, 56, 7.6, 32), 0, 1.4));
  put(solid(g), prism(P, front, disc(2, 56, 5, 24), disc(2, 56, 4, 24), 1.4, 7.5));

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const rot = sp.x;
    if (Math.abs(rot - last) < 0.05) return;
    last = rot;
    for (const t of tiers) {
      const a = (rot * t.f * Math.PI) / 180;
      const placed = t.items.map((it) => {
        const ang = it.a0 + a, x = t.r * Math.cos(ang), y = t.r * Math.sin(ang);
        put(it.s, shape(t.k, it.j, x, y, t.z + 1.8));
        return { it, d: x + y };
      }).sort((p, q) => p.d - q.d);
      for (const { it, d } of placed) (d < 0 ? t.farG : t.nearG).appendChild(it.s.g);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(sx) {
    sp.t = sx == null ? 0 : clamp((sx - 200) / 110, -1, 1) * 120;
    read.textContent = sx == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(Math.hypot(x, y - 10) < 110 ? p[0] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "teatime",
  means: "A three-tier cake stand with a teapot and cup: the pointer's place across the table turns the tiers, each a little more than the last.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 200], [290, 210], [200, 165], null],
  mount,
});
