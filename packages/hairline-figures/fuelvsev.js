/**
 * Petrol vs electric: a beam balance on a post, a cradle hanging from each
 * end, a car in each cradle; a fuel pump with its nozzle stands by the left
 * car, a charging post with its plug by the right one. The pointer's side and
 * distance from the post tip the beam, on a spring. At rest the beam leans a
 * little to the petrol side, the beam bright.
 *
 * The pattern: one continuous input (spring) tipping a linked pair.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 70, A = 60, DROP = 50, L = 18, W = 10, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tip = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-84, -24, 6], [84, 24, 6], [-84, 24, 6], [84, -24, 6], [-62, -20, H + 20], [62, 20, H + 20], [0, 30, 0], [0, -30, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-18, -30, 18, 30, 6, 2);
  const sides = [-1, 1].map(() => {
    const o = { g: mk("g", {}, g) };
    o.rods = mk("path", { class: "nf" }, o.g);
    o.pan = solid(o.g);
    o.prop = solid(o.g); o.lead = mk("path", { class: "nf" }, o.g);
    o.fw = [0, 1].map(() => mk("path", {}, o.g)); o.body = solid(o.g); o.cab = solid(o.g); o.nw = [0, 1].map(() => mk("path", {}, o.g));
    o.rodsN = mk("path", { class: "nf" }, o.g);
    return o;
  });
  const mid = mk("g", {}, g);
  sides[0].g.before(mid);
  put(solid(mid), prism(P, front, br, bi, -3, 0));
  const foot = rrect(-8, -8, 8, 8, 3, 4), top = rrect(-3, -3, 3, 3, 1.5, 4), tin = rrect(-2.2, -2.2, 2.2, 2.2, 1, 4);
  put(solid(mid), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(tin, front), H)) });
  const beam = mk("path", { class: "sil hi" }, g);
  sides[1].g.before(beam);
  sides[0].g.after(mid);
  const B0 = rings(-L, -W, L, W, 6, 2);
  const ft = rrect(-L * 0.55, -W + 1, L * 0.3, W - 1, 5, 4), tp = rrect(-L * 0.42, -W + 3, L * 0.12, W - 3, 4, 4), ti = rrect(-L * 0.42 + 1.2, -W + 4.2, L * 0.12 - 1.2, W - 4.2, 3, 4);
  const sh = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = (deg * Math.PI) / 180, ex = A * Math.cos(a), ez = A * Math.sin(a);
    const bp = [];
    for (const s of [-1, 1]) for (const y of [-2.5, 2.5]) for (const dz of [-2.5, 2.5]) bp.push(P(s * ex - dz * Math.sin(a) * 0, y, H + s * ez + dz));
    beam.setAttribute("d", poly(hull(bp)));
    sides.forEach((o, k) => {
      const s = k ? 1 : -1, cx = s * ex, zt = H + s * ez, z0 = zt - DROP;
      const [pr, pi] = rings(cx - 22, -16, cx + 22, 16, 4, 1.4);
      put(o.pan, prism(P, front, pr, pi, z0 - 3, z0));
      o.rods.setAttribute("d", open([P(cx - 20, -14, z0), P(cx, -14, zt), P(cx + 20, -14, z0)]) + open([P(cx, -14, zt), P(cx, 14, zt)]));
      o.rodsN.setAttribute("d", open([P(cx - 20, 14, z0), P(cx, 14, zt), P(cx + 20, 14, z0)]));
      const px = cx - s * 14;
      const [qr, qi] = rings(px - 4, -15, px + 4, -9, 1.6, 0.8);
      put(o.prop, prism(P, front, qr, qi, z0, z0 + (k ? 26 : 22)));
      o.lead.setAttribute("d", k
        ? open([P(px, -12, z0 + 24), P(px + 3, -12, z0 + 30), P(cx + 6, -8, z0 + 22), P(cx + 4, -W, z0 + 10)])
        : open([P(px, -12, z0 + 20), P(px - 4, -12, z0 + 28), P(cx - 10, -8, z0 + 20), P(cx - 12, -W, z0 + 10)]));
      put(o.body, prism(P, front, sh(B0[0], cx, 2), sh(B0[1], cx, 2), z0 + 4, z0 + 12));
      put(o.cab, { sil: poly(hull(ringAt(P, sh(ft, cx, 2), z0 + 12).concat(ringAt(P, sh(tp, cx, 2), z0 + 20)))), crease: open(ringAt(P, run(sh(ti, cx, 2), front), z0 + 20)) });
      [-1, 1].forEach((side) => [-L * 0.6, L * 0.6].forEach((wx, j) => {
        const pts = [];
        for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; pts.push(P(cx + wx + 4.5 * Math.cos(t), 2 + side * (W + 0.3), z0 + 4.5 + 4.5 * Math.sin(t))); }
        (side > 0 ? o.nw : o.fw)[j].setAttribute("d", poly(pts));
      }));
    });
  }

  const T = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(T.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(x) > 90 || Math.abs(y) > 60) return leave();
    sp.t = clamp(-x / 70, -1, 1) * tip;
    read.textContent = (sp.t > 0 ? "fuel " : "ev ") + Math.abs(Math.round(sp.t)) + "°";
    T.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; T.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tip = v; }, destroy: bag.dispose };
}

hairline({
  name: "fuelvsev",
  means: "A beam balance with a petrol car by a pump on one side and an electric car by a charger on the other: the pointer's side tips it.",
  rules: [3, 5, 8],
  range: [8, 14, 18],
  tour: [[119, 196], [200, 236], [281, 277], null],
  mount,
});
