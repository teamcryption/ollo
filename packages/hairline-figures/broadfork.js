/**
 * Broadfork: a wide garden fork standing in a bed, two long handles with
 * T-grips on a crossbar, five curved tines sunk in the soil. The pointer is
 * how far the handles are levered back: across the bed the frame tips on a
 * spring, the tines rise and the slab of soil in front of them heaves up. At
 * rest the fork leans a little and the grips are bright. The slider is how
 * quickly the fork follows (a stiffer or softer spring).
 *
 * The pattern: a continuous lever (one spring, on an angle); the hit is a
 * fixed screen band taken from the rest pose, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], REST = 0.12, HX = 22, HL_ = 72;
const TINE = [[0, 0], [3, -10], [7, -20], [13, -28]], YF = 22, TX = [-20, -10, 0, 10, 20];
function cyl(P, c, d, r, L, r1 = r, n = 28) {
  const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (off, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ring(-L / 2, r).concat(ring(L / 2, r1)))), crease: poly(dv > 0 ? ring(L / 2, r1 - 0.7) : ring(-L / 2, r - 0.7)) };
}
const ang = (s) => lerp(8, 55, s);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = [[-40, -36, -8], [40, 36, -8], [40, -36, 0], [-40, 36, 0], [-28, 22, 11], [28, 22, 11]];
  for (const s of [0, 1]) {
    const f = (ang(s) * Math.PI) / 180;
    for (const x of [-HX - 6, HX + 6]) ext.push([x, -HL_ * Math.sin(f), HL_ * Math.cos(f) + 10 * s + 2]);
  }
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -36, 40, 36, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, -8, 0));
  const hs = [solid(g), solid(g)], grips = [solid(g), solid(g)];
  const bar = solid(g);
  const tines = mk("path", { class: "nf sil" }, g);
  const clod = solid(g);
  const tinesF = mk("path", { class: "nf sil" }, g);
  const [cr, ci] = rings(-28, 8, 28, YF, 5, 1.4);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const f = (ang(s) * Math.PI) / 180, c = Math.cos(f), sn = Math.sin(f), zo = 1 + 10 * s;
    const W = (x, y, z) => [x, y * c - z * sn, y * sn + z * c + zo];
    const up = [0, -sn, c];
    [-HX, HX].forEach((x, k) => {
      put(hs[k], cyl(P, W(x, 0, HL_ / 2), up, 1.6, HL_));
      put(grips[k], cyl(P, W(x, 0, HL_), [1, 0, 0], 1.9, 12));
    });
    put(bar, cyl(P, W(0, 0, 0), [1, 0, 0], 2.4, 50));
    let d = "", dF = "";
    for (const x of TX) {
      const pts = TINE.map(([y, z]) => W(x, y, z)), keep = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (b[2] >= 0) { keep.push(b); continue; }
        if (a[2] > 0) { const t = a[2] / (a[2] - b[2]); keep.push(a.map((v, j) => v + (b[j] - v) * t)); }
        break;
      }
      const bk = [], fr = [];
      keep.forEach((q, i) => {
        const p = keep[i - 1];
        if (p && (p[1] - YF) * (q[1] - YF) < 0) { const t = (YF - p[1]) / (q[1] - p[1]), m = p.map((v, j) => v + (q[j] - v) * t); bk.push(m); fr.push(m); }
        (q[1] <= YF ? bk : fr).push(q);
      });
      if (bk.length > 1) d += open(bk.map((q) => P(...q)));
      if (fr.length > 1) dF += open(fr.map((q) => P(...q)));
    }
    tines.setAttribute("d", d);
    tinesF.setAttribute("d", dF);
    put(clod, prism(P, front, cr, ci, 0, lerp(1.5, 11, s)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((q) => P(...q)), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    for (const gr of grips) gr.sil.classList.toggle("hi", !on);
    clod.sil.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(ang(over))}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
      over = inside ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "broadfork",
  means: "A broadfork in a bed: across it the long handles lever back, the tines rise and the soil in front heaves up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 218], [110, 210], [280, 215], null],
  mount,
});
