/**
 * Mud pump: a triplex drilling pump on its skid, the power end with its
 * drive sheave, three piston rods running across to the fluid end and a
 * discharge line over the top. The pointer's nearness is the stroke rate:
 * the closer it comes, the faster the three collars cycle, a third of a turn
 * apart. At rest the pump stands still mid-stroke, the middle collar bright.
 * The slider is the top rate.
 *
 * The pattern: a continuous rate on a spring, read from the pointer's
 * distance to a fixed screen point; the collar picked is the nearest at rest.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const YS = [8, 20, 32], ZR = 21, REACH = 150;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-4, -6, 0], [86, -6, 0], [86, 46, 0], [-4, 46, 0], [0, 0, 36], [72, -6, 32], [72, 46, 32]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  /** A round bar along x, from x0 to x1, at (y, z). */
  function bar(x0, x1, y, z, r) {
    const ring = (x) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
    return { sil: poly(hull(ring(x0).concat(ring(x1)))), crease: open([P(x0 + 0.5, y, z + r * 0.6), P(x1 - 0.5, y, z + r * 0.6)]) };
  }
  /** A round bar along y, from y0 to y1, at (x, z). */
  function barY(y0, y1, x, z, r) {
    const ring = (y) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
    return { sil: poly(hull(ring(y0).concat(ring(y1)))), crease: open([P(x, y0 + 0.5, z + r * 0.6), P(x, y1 - 0.5, z + r * 0.6)]) };
  }

  // the skid, the power end and its sheave on the near side
  box(-4, -6, 86, 46, 0, 4, 3, 1.2);
  box(0, 0, 38, 40, 4, 34, 7, 1.6);
  const sheave = solid(g);
  put(sheave, barY(40, 44, 17, 19, 12.5));
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(17 + 4 * Math.cos(t), 44, 19 + 4 * Math.sin(t)); })) }, sheave.g);

  // the three rods with their collars, far to near
  const rods = YS.map((y, k) => {
    const rod = solid(g);
    put(rod, bar(38, 65, y, ZR, 2.2));
    return { k, y, col: solid(g), last: NaN, at: P(51, y, ZR + 4) };
  });
  // the fluid end, its three valve caps and the discharge line on top
  const fe = box(64, -2, 80, 42, 4, 26, 4, 1.4);
  const caps = YS.map((y) => poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(80, y + 4.5 * Math.cos(t), 15 + 4.5 * Math.sin(t)); }))).join("");
  mk("path", { class: "nf lo", d: caps }, fe.g);
  put(solid(g), barY(-6, 46, 72, 29.5, 3.2));

  const sp = spring(0);
  let phase = 0.4, over = null;
  function draw() {
    for (const r of rods) {
      const s = 4.5 * Math.sin(phase + (r.k * 2 * Math.PI) / 3);
      if (s === r.last) continue;
      r.last = s;
      put(r.col, bar(48 + s, 54 + s, r.y, ZR, 4.2));
    }
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt), rate = Math.max(0, sp.x);
    phase += (dt * rate * 2 * Math.PI) / 60;
    draw();
    return m || rate > 0.2;
  });
  bag.add(B.unregister);

  function aim(p) {
    let rate = 0, pick = -1;
    if (p) {
      const c = P(36, 20, ZR), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < REACH) {
        rate = lerp(30, top, clamp(1 - d / REACH, 0, 1));
        let bd = Infinity;
        rods.forEach((r) => { const dd = Math.hypot(p[0] - r.at[0], p[1] - r.at[1]); if (dd < bd) { bd = dd; pick = r.k; } });
      }
    }
    sp.t = rate;
    rods.forEach((r) => r.col.sil.classList.toggle("hi", r.k === (pick < 0 ? 1 : pick)));
    read.textContent = pick < 0 ? "rest" : Math.round(rate) + " spm";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: (p) => { over = p; aim(p); }, leave: () => { over = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "mudpump",
  means: "A triplex mud pump: its three piston collars cycle faster the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 180],
  tour: [[217, 158], [170, 180], [250, 210], null],
  mount,
});
