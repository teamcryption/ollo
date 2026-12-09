/**
 * Vacuum former: a cabinet with a heater tower at the back, a clamp frame
 * holding a plastic sheet, a heater hood that slides out of the tower over
 * the sheet, and a platen carrying a mould beneath. The pointer's height
 * raises the platen: the hood slides back into the tower and the mould rises
 * into the sheet, which drapes over it. At rest the hood is half out, bright.
 * The slider is how quickly the platen follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value on a spring; the hit is a fixed screen band.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 24, FZ = 40, FT = 3, RISE = 13, MH = 14, REST = 0.45, TW = 36;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [100, 52, 0], [100, 0, 0], [0, 52, 0], [0, 0, 66], [100, 52, FZ + FT], [0, 52, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  const base = box(0, 0, 100, 52, 5, 1.6, 0, BZ);
  // the vacuum gauge on the near face
  const gauge = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; gauge.push(P(70 + 4.5 * Math.cos(a), 52, 12 + 4.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(gauge) + open([P(70, 52, 12), P(72.5, 52, 14.5)]) }, base.g);
  box(0, 0, TW, 52, 5, 1.6, BZ, 66);
  const plat = solid(g), mould = solid(g);
  box(TW, 2, 96, 50, 4, 5, FZ, FZ + FT);
  const tent = solid(g), hood = solid(g);
  const sheetFoot = rrect(42, 8, 90, 44, 3, 8);
  const mTop = rrect(57.4, 13.4, 80.6, 38.6, 4.6, 8), mIn = rrect(59, 15, 79, 37, 3, 8);
  const [mo, mi] = rings(58, 14, 80, 38, 4, 1.4), [po, pi] = rings(48, 6, 92, 46, 4, 1.4);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, act = null;
  function draw(p) {
    const q = Math.round(p * 1000) / 1000;
    if (q === last) return;
    last = q;
    const pz = BZ + RISE * clamp(q, 0, 1), mt = pz + 3 + MH;
    put(plat, prism(P, front, po, pi, pz, pz + 3));
    put(mould, prism(P, front, mo, mi, pz + 3, mt));
    if (mt > FZ + FT + 0.3) {
      tent.sil.setAttribute("d", poly(hull(ringAt(P, sheetFoot, FZ + FT).concat(ringAt(P, mTop, mt + 0.6)))));
      tent.cr.setAttribute("d", open(ringAt(P, run(mIn, front), mt + 0.6)));
    } else { tent.sil.setAttribute("d", ""); tent.cr.setAttribute("d", ""); }
    const out = 50 * clamp(1 - q * 1.5, 0, 1);
    if (out < 1) { hood.sil.setAttribute("d", ""); hood.cr.setAttribute("d", ""); }
    else box(TW, 4, TW + out, 48, Math.min(4, out / 2.2), Math.min(1.4, out / 3), 54, 62, hood);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const yb = P(70, 26, BZ)[1], yt = P(70, 26, BZ + RISE + MH + 10)[1];
  const xl = P(0, 52, 0)[0] - 12, xr = P(100, 0, 0)[0] + 12, yTop = P(0, 0, 66)[1] - 12, yBot = P(100, 52, 0)[1] + 12;
  function set(p) {
    act = p;
    sp.t = p ?? REST;
    hood.sil.classList.toggle("hi", p === null);
    plat.sil.classList.toggle("hi", p !== null);
    read.textContent = p === null ? "rest" : Math.round(p * 100) + "%";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xl || sx > xr || sy < yTop || sy > yBot ? null : clamp((yb - sy) / (yb - yt), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "vacuumformer",
  means: "A vacuum former: the pointer raises the platen, the heater slides back and the mould rises into the clamped sheet.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[230, 210], [231, 149], [230, 108], null],
  mount,
});
