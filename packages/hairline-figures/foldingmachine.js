/**
 * Folding machine: a desktop letter folder, a body with two fold plates
 * jutting from its side, an angled feed tray rising from its top with a sheet
 * lying on it, and a low output tray. The pointer feeds the sheet: the
 * further along the machine it is, the further the sheet slides down into the
 * rollers, on a spring, and a letter folded in thirds slides out onto the
 * output tray. At rest a sheet is half fed, bright. The slider is the reach.
 *
 * The pattern: one continuous value along the machine, read from the
 * pointer's screen x against fixed ends of the rest pose.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX0 = 30, BX1 = 72, BZ = 28, LEN = 44, SL = 42, PK = 18, REST = 0.45;
const DX = -34 / 41, DZ = 23 / 41, TX = 35, TZ = BZ + 0.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  const tray = (u, y, dz) => [TX + u * DX, y, TZ + u * DZ + dz];
  fit(C, [[BX0, 0, 0], [108, 52, 0], [108, 0, 0], [BX0, 52, 0], tray(LEN, 4, 2), tray(LEN, 36, 2)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  // a thin plate lying on the feed tray's slope, from u0 to u1 along it
  function slab(el, u0, u1, y0, y1, z0, z1) {
    const ring = fillet([[u0, y0], [u1, y0], [u1, y1], [u0, y1]], [1.5, 1.5, 1.5, 1.5], 4);
    const top = ring.map(([u, y]) => P(...tray(u, y, z1))), bot = ring.map(([u, y]) => P(...tray(u, y, z0)));
    put(el, { sil: poly(hull(top.concat(bot))), crease: poly(top) });
  }

  // the body, its roller slot, and the two fold plates jutting from its side
  const body = box(BX0, 0, BX1, 40, 0, BZ, 6, 2.2);
  mk("path", { class: "nf lo", d: seg(P(TX + 1, 5, BZ), P(TX + 1, 35, BZ)) }, body.g);
  box(38, 36, 62, 50, 9, 10.6, 2, 0.7);
  box(38, 36, 62, 52, 17, 18.6, 2, 0.7);
  // the feed tray with its sheet
  slab(solid(g), 0, LEN, 4, 36, 0, 1.6);
  const sheet = solid(g);
  // the output tray and the folded letter on it
  box(BX1 - 2, 6, 108, 34, 2, 3.6, 3, 1.2);
  const pack = solid(g), layers = mk("path", { class: "nf lo" }, pack.g);

  const sp = spring(REST);
  let last = NaN;
  function draw(p) {
    if (p === last) return;
    last = p;
    const f = clamp(p / 0.8, 0, 1), o = clamp((p - 0.2) / 0.8, 0, 1);
    if (f > 0.98) put(sheet, { sil: "", crease: "" });
    else slab(sheet, 0, SL * (1 - f), 7, 33, 1.6, 2.4);
    if (o < 0.06) { put(pack, { sil: "", crease: "" }); layers.setAttribute("d", ""); } else {
      const x1 = BX1 + PK * o, [r, i] = rings(BX1, 8, x1, 32, 1.4, 0.6);
      put(pack, prism(P, front, r, i, 3.6, 6.6));
      layers.setAttribute("d", seg(P(BX1, 32, 4.6), P(x1 - 1, 32, 4.6)) + seg(P(BX1, 32, 5.6), P(x1 - 1, 32, 5.6)));
    }
    const out = o > 0.5;
    sheet.sil.classList.toggle("hi", !out);
    pack.sil.classList.toggle("hi", out);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen x between the tray's far end and the output tray's end, from the rest pose
  const xl = P(...tray(LEN, 36, 0))[0], xr = P(108, 6, 0)[0], yt = P(...tray(LEN, 4, 0))[1] - 10, yb = P(BX1, 52, 0)[1] + 10;
  let t = -1;
  function set(v) {
    t = v;
    sp.t = t < 0 ? REST : t * reach;
    const o = clamp((sp.t - 0.2) / 0.8, 0, 1);
    read.textContent = t < 0 ? "rest" : "folds " + (o > 0.66 ? 2 : o > 0.2 ? 1 : 0);
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xl - 10 || sx > xr + 10 || sy < yt || sy > yb ? -1 : clamp((sx - xl) / (xr - xl), 0, 1)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (t >= 0) set(t); }, destroy: bag.dispose };
}

hairline({
  name: "foldingmachine",
  means: "A desktop paper folder: the further along it the pointer is, the further the sheet feeds in and a letter folded in thirds slides out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[126, 100], [200, 170], [257, 236], null],
  mount,
});
