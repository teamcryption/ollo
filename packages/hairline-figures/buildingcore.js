/**
 * Steel frame building: a three-storey bolted frame on its slab, six columns
 * and seven beams to a storey, splice plates at the column ends and a cross
 * brace on each end bay. The pointer picks a storey by height: every storey
 * up to it is down and bolted, and those above hang clear, their beams
 * higher than their columns, dropping in floor by floor from the one picked.
 * At rest the top storey is on its way down, its beams bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a stack; the hit is read on the frame's two
 * near faces as built, which never move.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 50, L = 2 * BX, W = 50, H = 22, F = 3, Z0 = 6, CW = 2.3, BH = 5;
const REST = [[0, 0], [0, 0], [5, 12]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-8, -8, 0], [L + 8, W + 8, 0], [L + 8, -8, 0], [-8, W + 8, 0], [0, 0, Z0 + F * H + 23]], 200, 167);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-8, -8, L + 8, W + 8, 5, 2);
  put(solid(g), prism(P, front, sr, si, 0, Z0 - 1));

  // the parts of a storey, far to near
  const parts = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = i * BX, y = j * W;
    parts.push({ col: true, x, y, o: x + y });
    if (i < 2) parts.push({ ax: "x", x0: x + CW, x1: x + BX - CW, y0: y - 1.7, y1: y + 1.7, o: x + y + BX / 2 });
    if (j < 1) parts.push({ ax: "y", x0: x - 1.7, x1: x + 1.7, y0: y + CW, y1: y + W - CW, o: x + y + W / 2, brace: i === 2 });
  }
  parts.sort((a, b) => a.o - b.o);

  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); };
  const floors = [];
  for (let f = 0; f < F; f++) {
    const fg = mk("g", {}, g);
    floors.push({
      f, c: tween(REST[f][0]), b: tween(REST[f][1]), lc: NaN, lb: NaN,
      parts: parts.map((p) => { const s = solid(fg); return { ...p, s, plate: p.col ? solid(s.g) : null, m: mk("path", { class: "nf lo" }, s.g) }; }),
    });
  }

  function draw(fl, uc, ub) {
    if (uc === fl.lc && ub === fl.lb) return;
    fl.lc = uc; fl.lb = ub;
    const z0 = Z0 + fl.f * H + uc, z1 = z0 + H, bz = Z0 + (fl.f + 1) * H + ub - BH - 1;
    for (const p of fl.parts) {
      if (p.col) {
        box(p.s, p.x - CW, p.y - CW, p.x + CW, p.y + CW, z0, z1, 0.6, 0.6);
        // the splice plate at its foot, with the column's web line above it
        box(p.plate, p.x - CW - 1.6, p.y - CW - 1.6, p.x + CW + 1.6, p.y + CW + 1.6, z0 - 1, z0 + 0.8, 0.8, 0.6);
        p.m.setAttribute("d", seg(P(p.x, p.y + CW, z0 + 3), P(p.x, p.y + CW, z1 - 2)) + seg(P(p.x + CW, p.y, z0 + 3), P(p.x + CW, p.y, z1 - 2)));
      } else {
        box(p.s, p.x0, p.y0, p.x1, p.y1, bz, bz + BH, 0.5, 0.5);
        // the flange lines, and the bolted cleat at either end
        const on = p.ax === "x" ? (t, z) => P(p.x0 + t, p.y1, bz + z) : (t, z) => P(p.x1, p.y0 + t, bz + z);
        const n = p.ax === "x" ? p.x1 - p.x0 : p.y1 - p.y0;
        let d = seg(on(0.5, 1.2), on(n - 0.5, 1.2)) + seg(on(0.5, BH - 1.2), on(n - 0.5, BH - 1.2)) + seg(on(5, 1.2), on(5, BH - 1.2)) + seg(on(n - 5, 1.2), on(n - 5, BH - 1.2));
        p.m.setAttribute("d", d);
      }
    }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const fl of floors) {
      draw(fl, tval(fl.c, now), tval(fl.b, now));
      if (!tdone(fl.c, now) || !tdone(fl.b, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The storey under the point, on the near face it falls on, with the frame as built. */
  const corner = P(L, W, 0), c45 = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k);
  function hit([sx, sy]) {
    const d = (sx - corner[0]) / (C.S * c45), x = d < 0 ? L + d : L, y = d < 0 ? W : W - d;
    if (x < -10 || y < -10) return -1;
    const z = (P(x, y, 0)[1] - sy) / (C.S * zf) - Z0;
    if (z < -12 || z > F * H + 62) return -1;
    return clamp(Math.floor(z / H), 0, F - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    floors.forEach((fl, f) => {
      const over = a < 0 ? 0 : f - a, wait = from < 0 ? 0 : Math.abs(f - from) * stag;
      const [uc, ub] = a < 0 ? REST[f] : over <= 0 ? [0, 0] : over === 1 ? [8, 14] : [16, 22];
      tset(fl.c, uc, now, wait);
      tset(fl.b, ub, now, wait);
      for (const p of fl.parts) if (!p.col) p.s.sil.classList.toggle("hi", f === (a < 0 ? F - 1 : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " floors" : " floor");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "buildingcore",
  means: "A three-storey bolted steel frame: storeys up to the pointer are down and bolted, and the beams above hang ready to drop in.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[165, 230], [165, 189], [165, 154], null],
  mount,
});
