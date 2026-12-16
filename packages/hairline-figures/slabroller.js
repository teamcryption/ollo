/**
 * Slab roller: a potter's table on four legs, a roller carriage that
 * straddles it on two cheeks, and a crank wheel on the near side. Ahead of
 * the roller lies a thick lump of clay; behind it a thin, flat slab. The
 * pointer's place along the table sets where the carriage rolls to, on a
 * spring, and the crank turns with it. At rest the roller sits halfway,
 * bright. The slider is how far it may roll.
 *
 * The pattern: one part follows the pointer (slide); the hit is the table
 * top's fixed plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -46, X1 = 46, W = 22, TZ = 24, TH = 3.5, R = 6.5, SL = 1.5, THK = 5.5, CW = 10, REST = -4;
const XMIN = X0 + 3 + R + 2, XMAX = X1 - 13, AZ = TZ + SL + R;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[X0, -W - 5, 0], [X1, W + 14, 0], [X1, -W - 5, 0], [X0, W + 14, 0], [X0, 0, AZ + CW + 2], [X1, W + 14, AZ + CW]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cy = (x, y, z, r, n = 28) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); } return o; };
  const cheekProf = (x) => fillet([[x - 8, TZ - 6], [x + 8, TZ - 6], [x + 8, AZ + 5], [x - 8, AZ + 5]], [2, 2, 4, 4], 4);
  const plate = (prof, y0, y1) => ({ s: poly(hull(prof.map(([x, z]) => P(x, y0, z)).concat(prof.map(([x, z]) => P(x, y1, z))))), f: poly(prof.map(([x, z]) => P(x, y1, z))) });
  const pair = (gp) => ({ sil: mk("path", { class: "sil" }, gp), cr: mk("path", { class: "nf lo" }, gp) });

  // the far cheek stands behind the whole table, so it is painted first
  const farC = pair(mk("g", {}, g));
  for (const [lx, ly] of [[X0 + 4, -W + 4], [X0 + 4, W - 4], [X1 - 4, -W + 4], [X1 - 4, W - 4]]) {
    const [r, i] = rings(lx - 2.5, ly - 2.5, lx + 2.5, ly + 2.5, 1.5, 0.6);
    put(solid(g), prism(P, front, r, i, 0, TZ - TH));
  }
  const [tr, ti] = rings(X0, -W, X1, W, 4, 1.2);
  put(solid(g), prism(P, front, tr, ti, TZ - TH, TZ));
  const thin = solid(g);
  const rg = mk("g", {}, g), roll = mk("path", { class: "sil hi" }, rg), cap = mk("path", { class: "nf lo" }, rg);
  const thick = solid(g);
  const nearC = pair(mk("g", {}, g));
  const axle = mk("path", { class: "sil" }, g);
  const wg = mk("g", {}, g), wheel = mk("path", { class: "sil" }, wg), spokes = mk("path", { class: "nf lo" }, wg);
  const knob = mk("path", { class: "sil" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw(x) {
    if (x === last) return;
    last = x;
    let p = plate(cheekProf(x), -W - 5, -W - 3);
    farC.sil.setAttribute("d", p.s); farC.cr.setAttribute("d", p.f);
    const [a, ai] = rings(X0 + 3, -W + 3, x, W - 3, 2, 0.6);
    put(thin, prism(P, front, a, ai, TZ, TZ + SL));
    roll.setAttribute("d", poly(hull(cy(x, -W - 1, AZ, R).concat(cy(x, W + 1, AZ, R)))));
    cap.setAttribute("d", poly(cy(x, W + 1, AZ, R - 1.6)));
    const [b, bi] = rings(x + 6, -W + 3, X1 - 3, W - 3, 2.5, 1);
    put(thick, prism(P, front, b, bi, TZ, TZ + THK));
    p = plate(cheekProf(x), W + 3, W + 5);
    nearC.sil.setAttribute("d", p.s); nearC.cr.setAttribute("d", p.f);
    axle.setAttribute("d", poly(hull(cy(x, W + 5, AZ, 2, 16).concat(cy(x, W + 8, AZ, 2, 16)))));
    wheel.setAttribute("d", poly(hull(cy(x, W + 8, AZ, CW, 40).concat(cy(x, W + 9.5, AZ, CW, 40)))));
    const ang = -(x - REST) / R;
    let d = poly(cy(x, W + 9.5, AZ, CW - 2, 40)) + poly(cy(x, W + 9.5, AZ, 2.4, 16));
    for (let k = 0; k < 3; k++) {
      const t = ang + (k * Math.PI * 2) / 3, c = Math.cos(t), s = Math.sin(t);
      d += seg(P(x + 2.4 * c, W + 9.5, AZ + 2.4 * s), P(x + (CW - 2) * c, W + 9.5, AZ + (CW - 2) * s));
    }
    spokes.setAttribute("d", d);
    const kx = x + (CW - 1) * Math.cos(ang), kz = AZ + (CW - 1) * Math.sin(ang);
    knob.setAttribute("d", poly(hull(cy(kx, W + 9.5, kz, 1.7, 14).concat(cy(kx, W + 15, kz, 1.7, 14)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t, on) {
    sp.t = t;
    read.textContent = on ? Math.round((t - XMIN) * 0.6) + "cm" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, TZ);
    if (Math.abs(wy) > W + 22 || wx < X0 - 20 || wx > X1 + 20) return aim(REST, false);
    aim(clamp(wx, XMIN, Math.min(XMAX, XMIN + reach)), true);
  }
  aim(REST, false);
  bag.add(pointer(stage, { move, leave: () => aim(REST, false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "slabroller",
  means: "A pottery slab roller: the carriage rolls along the table to the pointer, leaving a flat clay slab behind it.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 66],
  tour: [[248, 163], [170, 140], [300, 190], null],
  mount,
});
