/**
 * Flower shop: a three-step stand of flower buckets against the shop wall,
 * under a scalloped awning: round blooms, daisies and tulips. The pointer
 * ranges over the stand: the bunch under it shoots up and opens, and the
 * bunches around it grow less the farther they stand. At rest the flowers
 * are low and uneven, one bunch taller and bright. The slider is the reach.
 *
 * The pattern: a field under the pointer (terrain); each bucket is tested
 * at its resting place on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, run, solid,
} = HL;

const X1 = 132, D = 66, COLS = 4, ROWZ = [32, 17, 2], ROWY = [15, 34, 53], BH = 12, WALL = 100, AY = 32, AZ = 82;
const REST = [[0.22, 0.06, 0.26, 0.12], [0.06, 0.62, 0.14, 0.26], [0.24, 0.08, 0.2, 0.04]], FAV = 5;
const SPOTS = [[-5, 0], [5.4, -0.6], [0, 4.4], [-3, -4.4], [4.2, -5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.78;
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, WALL], [X1, 0, WALL], [X1, D, -4], [0, D, -4], [X1, 0, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, par = g) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };

  // the pavement, the shop wall, and the stand's two steps
  box(0, 0, X1, D, -4, 0, 3, 1.4);
  box(4, 0, X1 - 4, 5, 0, WALL, 1.6, 0.8);
  const shade = [];
  for (let k = 0; k < 2; k++) { const x = 16 + k * 52; shade.push(poly([[x, 50], [x + 48, 50], [x + 48, 66], [x, 66]].map(([u, z]) => P(u, 5, z)))); }
  mk("path", { class: "nf lo", d: shade.join("") }, g);

  box(4, AY - 4, 7, AY - 1, 0, AZ - 4, 1, 0.5);
  const buckets = [];
  for (let r = 0; r < 3; r++) {
    if (r < 2) box(10, 5, X1 - 10, ROWY[r] + 9.5, 0, ROWZ[r], 2, 1.2);
    for (let c = 0; c < COLS; c++) {
      const x = 25 + c * 27.4, y = ROWY[r], z = ROWZ[r] - (r === 2 ? 2 : 0);
      const at = (R) => circ(R, 28).map((s) => ({ ...s, u: s.u + x, v: s.v + y }));
      const grp = mk("g", {}, g), el = solid(grp);
      put(el, {
        sil: poly(hull(ringAt(P, at(5.6), z).concat(ringAt(P, at(7.6), z + BH)))),
        crease: poly(ringAt(P, at(6.6), z + BH)) + open(ringAt(P, run(at(7), front), z + BH * 0.62)),
      });
      const stems = mk("path", { class: "nf sil" }, grp);
      const heads = SPOTS.map(([u, v]) => ({ u, v, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) }));
      heads.sort((a, b) => a.u + a.v - b.u - b.v);
      const rim = mk("path", { class: "nf sil", d: open(ringAt(P, run(at(7.6), front), z + BH)) }, grp);
      buckets.push({ x, y, z: z + BH, k: r * COLS + c, kind: (r + c) % 3, rest: REST[r][c], h: spring(REST[r][c]), el, rim, stems, heads, last: NaN, mid: P(x, y, z + BH + 3) });
    }
  }

  // the awning: a sloped sheet from the wall, striped, its front edge scalloped
  box(X1 - 7, AY - 4, X1 - 4, AY - 1, 0, AZ - 4, 1, 0.5);
  const SC = 8, hem = [];
  for (let k = SC; k > 0; k--) for (let i = 0; i < 8; i++) {
    const w = X1 / SC, t = i / 8;
    hem.push(P((k - t) * w, AY, AZ - 5 - 3.4 * Math.sin(t * Math.PI)));
  }
  hem.push(P(0, AY, AZ - 5));
  mk("path", { class: "sil", d: poly([P(X1, 4, WALL - 2), P(X1, AY, AZ)].concat(hem, [P(0, AY, AZ), P(0, 4, WALL - 2)])) }, g);
  let lines = seg(P(0, AY, AZ), P(X1, AY, AZ));
  for (let k = 1; k < SC; k++) lines += open([P((k * X1) / SC, 4, WALL - 2), P((k * X1) / SC, AY, AZ), P((k * X1) / SC, AY, AZ - 5)]);
  mk("path", { class: "nf lo", d: lines }, g);

  /** One flower, facing the reader, as [outline, inner line]. */
  function flower(kind, [cx, cy], r) {
    const on = (a, q) => [cx + q * Math.cos(a), cy + q * Math.sin(a)], pts = [], eye = [];
    if (kind === 2) {
      const t = [[-0.75, 0.2], [-0.85, -0.5], [-0.8, -1.1], [-0.35, -0.65], [0, -1.25], [0.35, -0.65], [0.8, -1.1], [0.85, -0.5], [0.75, 0.2], [0.4, 0.65], [0, 0.8], [-0.4, 0.65]];
      return [poly(t.map(([u, v]) => [cx + u * r, cy + v * r])), ""];
    }
    const lobes = kind ? 6 : 5, deep = kind ? 0.26 : 0.12;
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push(on(a, r * (1 - deep + deep * Math.cos(a * lobes)))); }
    for (let i = 0; i < 14; i++) eye.push(on((i / 14) * Math.PI * 2, r * 0.36));
    return [poly(pts), poly(eye)];
  }
  function draw(b, v) {
    if (Math.abs(v - b.last) < 0.0005) return;
    b.last = v;
    let d = "";
    b.heads.forEach((h, i) => {
      const sp = 0.72 + v * 0.62, top = b.z + 3 + v * 19 + (i % 2) * 2 + (i === 2 ? 2.5 : 0);
      const e = P(b.x + h.u * sp, b.y + h.v * sp, top), [o, c] = flower(b.kind, e, 4.6 + v * 3.4);
      d += seg(P(b.x + h.u * 0.5, b.y + h.v * 0.5, b.z), e);
      h.sil.setAttribute("d", o); h.cr.setAttribute("d", c);
    });
    b.stems.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of buckets) { if (stepS(b.h, dt)) moving = true; draw(b, b.h.x); }
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    let best = -1, bd = 34;
    if (p) for (const b of buckets) { const d = Math.hypot(p[0] - b.mid[0], (p[1] - b.mid[1]) * 1.2); if (d < bd) { bd = d; best = b.k; } }
    let n = 0;
    for (const b of buckets) {
      const d = best < 0 ? 0 : Math.hypot(p[0] - b.mid[0], (p[1] - b.mid[1]) * 1.2);
      b.h.t = best < 0 ? b.rest : clamp(1.06 - Math.max(0, d - 8) / reach, 0.04, 1);
      if (b.h.t > 0.5) n += SPOTS.length;
      const on = b.k === (best < 0 ? FAV : best);
      b.el.sil.classList.toggle("hi", on); b.rim.classList.toggle("hi", on); b.stems.classList.toggle("hi", on);
      for (const h of b.heads) h.sil.classList.toggle("hi", on);
    }
    read.textContent = best < 0 ? "rest" : n + " stems";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "flowershop",
  means: "A stepped stand of flower buckets under an awning: the bunch under the pointer grows and opens, those around it less.",
  rules: [1, 3, 4, 5],
  range: [60, 110, 160],
  tour: [[171, 130], [216, 200], [226, 255], null],
  mount,
});
