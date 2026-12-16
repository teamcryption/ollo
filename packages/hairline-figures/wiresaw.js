/**
 * Quarry wire saw: a long track with a fixed guide pulley at its far end and a
 * drive pulley on a carriage that slides along it, the wire running in a loop
 * round both. The pointer's place along the track is where the carriage
 * slides back to, on a spring, tensioning the loop. At rest the carriage
 * stands mid-track and the guide pulley is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous slide (terrain's spring on one value); the hit is
 * on a fixed plane at the pulleys' height.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 112, GX = 100, CZ = 26, RD = 13, RG = 9, T = 1.8, REST = 38, LO = 16, HI = 64;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, -6, 0], [L, 6, 0], [0, 6, 0], [L, -6, 0], [LO - RD, 0, CZ + RD], [GX + RG, 0, CZ + RG], [LO - RD, 0, CZ - RD]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(0, -6, L, 6, 3, 1);
  put(solid(g), prism(P, front, tr, ti, 0, 4));
  mk("path", { class: "nf lo", d: seg(P(4, -2.5, 4), P(L - 4, -2.5, 4)) + seg(P(4, 2.5, 4), P(L - 4, 2.5, 4)) }, g);
  const cart = solid(g), cpost = solid(g), drive = solid(g);
  const [gr, gi] = rings(GX - 4, -3, GX + 4, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, gr, gi, 4, CZ));
  const guide = solid(g);
  const wire = mk("path", { class: "nf sil" }, g);

  function wheel(s, cx, r) {
    const near = [], far = [], inn = [], hub = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      near.push(P(cx + r * c, T, CZ + r * sn)); far.push(P(cx + r * c, -T, CZ + r * sn));
      inn.push(P(cx + (r - 2.4) * c, T, CZ + (r - 2.4) * sn)); hub.push(P(cx + 2 * c, T, CZ + 2 * sn));
    }
    put(s, { sil: poly(hull(near.concat(far))), crease: poly(inn) + poly(hub) });
  }
  wheel(guide, GX, RG);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [cr, ci] = rings(x - 10, -8, x + 10, 8, 3, 1.2), [pr, pi] = rings(x - 3, -3, x + 3, 3, 1.4, 0.6);
    put(cart, prism(P, front, cr, ci, 4, 11));
    put(cpost, prism(P, front, pr, pi, 11, CZ));
    wheel(drive, x, RD);
    wire.setAttribute("d", seg(P(x, 0, CZ + RD), P(GX, 0, CZ + RG)) + seg(P(x, 0, CZ - RD), P(GX, 0, CZ - RG)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function slide(x) {
    const on = x !== null;
    sp.t = on ? x : REST;
    drive.sil.classList.toggle("hi", on);
    guide.sil.classList.toggle("hi", !on);
    read.textContent = on ? ((GX - x) / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (pt) => { const [x, y] = unproj(C, pt[0], pt[1], CZ); slide(x < -20 || x > L + 10 || Math.abs(y) > 34 ? null : clamp(x, LO, HI)); },
    leave: () => slide(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  slide(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wiresaw",
  means: "A quarry wire saw: the drive pulley's carriage slides along its track to the pointer, tensioning the wire loop.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 112], [110, 100], [230, 160], null],
  mount,
});
