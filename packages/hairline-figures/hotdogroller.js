/**
 * Hot dog roller: a counter grill, a low base between two end cheeks, eight
 * steel rollers across it and six sausages lying in the grooves between them,
 * each with a browned seam along its side. The pointer is where the sausages
 * should face: the rollers turn every sausage so its seam rolls toward the
 * pointer, the nearest one turning furthest, and that one is bright. At rest
 * the sausages lie at odd turns, one gap in the row, one sausage bright. The
 * slider is how quickly they roll (a stiffer or softer spring).
 *
 * The pattern: one of many in a single row, picked by the rest centre's
 * screen x; each sausage's turn is a spring.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RR = 5, RZ = 14, RS = 4.2, SZ = 21, LEN = 46, YR = 28;
const RX = Array.from({ length: 8 }, (_, i) => -42 + 12 * i);
const GROOVE = [0, 1, 2, 4, 5, 6], YOFF = [-3, 2, -1, 4, -2, 1], TURN = [20, -35, 10, -15, 40, -5], FAV = 2;
const V = [0.61, 0.61, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-52, -36, 0], [52, 36, 0], [52, -36, 0], [-52, 36, 0], [-52, -36, 26], [52, 36, 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ringY = (cx, y, cz, r, n = 20) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });

  const cheek = (y0, y1) => { const [o, i] = rings(-52, y0, 52, y1, 3, 1.2); put(solid(g), prism(P, front, o, i, 0, 17)); };
  cheek(-YR - 6, -YR);
  const [bo, bi] = rings(-50, -YR, 50, YR, 3, 1.4);
  put(solid(g), prism(P, front, bo, bi, 0, RZ - RR));

  const items = [];
  RX.forEach((x) => items.push({ x, roller: true }));
  GROOVE.forEach((gi, k) => {
    const x = RX[gi] + 6, y = YOFF[k], rest = rad(90 + TURN[k]);
    items.push({ x: x + 0.01, k, cx: x, y, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN });
  });
  items.sort((a, b) => a.x - b.x);
  const saus = [];
  for (const it of items) {
    if (it.roller) {
      mk("path", { class: "sil", d: poly(hull(ringY(it.x, -YR, RZ, RR).concat(ringY(it.x, YR, RZ, RR)))) }, g);
      continue;
    }
    const grp = mk("g", {}, g), y0 = it.y - LEN / 2, y1 = it.y + LEN / 2, pts = [];
    for (const s of [0, 0.4, 0.75, 1]) {
      const r = RS * Math.sqrt(1 - s * s), d = s * RS;
      pts.push(...ringY(it.cx, y0 + d, SZ, r), ...ringY(it.cx, y1 - d, SZ, r));
    }
    it.sil = mk("path", { class: "sil", d: poly(hull(pts)) }, grp);
    it.seam = mk("path", { class: "nf lo" }, grp);
    it.y0 = y0; it.y1 = y1;
    it.sx = P(it.cx, it.y, SZ)[0];
    saus.push(it);
  }
  cheek(YR, YR + 6);

  function draw(s) {
    const a = s.sp.x;
    if (Math.abs(a - s.last) < 1e-4) return;
    s.last = a;
    const c = Math.cos(a), n = Math.sin(a);
    if (V[0] * c + V[2] * n < 0.12) { s.seam.setAttribute("d", ""); return; }
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(P(s.cx + RS * c, s.y0 + 3 + (i / 8) * (LEN - 6), SZ + RS * n));
    s.seam.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of saus) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    if (over) for (const s of saus) { const d = Math.abs(over.sx - s.sx); if (d < bd) { bd = d; near = s; } }
    for (const s of saus) {
      if (!over) { s.sp.t = s.rest; continue; }
      const dx = over.x - s.cx, fall = 1 / (1 + Math.abs(dx) / 30);
      s.sp.t = rad(90 - clamp(dx * 2.4, -75, 75) * (0.35 + 0.65 * fall));
    }
    for (const s of saus) s.sil.classList.toggle("hi", over ? s === near : s.k === FAV);
    read.textContent = near ? Math.round(18 + Math.abs(over.x - near.cx) * 0.6) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], SZ);
      over = Math.abs(x) > 62 || Math.abs(y) > 46 ? null : { x, sx: p[0] };
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const s of saus) { s.sp.k = 100 * v; s.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hotdogroller",
  means: "A hot dog roller: the rollers turn every sausage so its seam faces the pointer, and the nearest one is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 128], [200, 146], [238, 164], null],
  mount,
});
