/**
 * Dental vibrator: a squat motor housing with a rocker switch on its front,
 * four rubber mounts on top and the round ribbed rubber platform they carry.
 * The platform shakes up as the pointer nears: it lifts off its mounts and
 * tips toward the pointer, more the nearer it is. At rest it sits low and a
 * little askew, bright. The slider is how far it shakes.
 *
 * The pattern: a continuous aim (terrain's spring, on a lift and a tilt); the
 * hit is on a fixed plane through the platform, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 22, H0 = 28, R = 24, TH = 3.4, MOUNTS = [[-13, -11], [13, -11], [-13, 11], [13, 11]];
const REST = { h: H0, tx: 0.04, ty: -0.05 }, RIBS = [7, 12.5, 18];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amount = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-28, -24, 0], [28, 24, 0], [28, -24, 0], [-28, 24, 0], [-R, -R, H0 + 22], [R, R, H0 + 22], [R, -R, H0 + 22], [-R, R, H0 + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const round = (r, n = 48) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([r * Math.cos(a), r * Math.sin(a)]); } return o; };

  // the housing: wider at the foot than at the top, the rocker switch on its +x face
  const foot = rrect(-28, -24, 28, 24, 11, 8), top = rrect(-24, -20, 24, 20, 9, 8), inner = rrect(-22.8, -18.8, 22.8, 18.8, 7.8, 8);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, BZ)))), crease: open(ringAt(P, run(inner, front), BZ)) });
  const sw = (y0, y1, z0, z1) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]].map(([y, z]) => P(27.2 - (z / BZ) * 3.2, y, z));
  mk("path", { class: "nf lo", d: poly(sw(4, 14, 6, 14)) + open([P(25.3 - 0.6, 9, 6), P(25.3 - 1.6, 9, 14)]) }, g);
  for (const [x, y] of MOUNTS) put(solid(g), prism(P, front, disc(x, y, 3.6, 16), disc(x, y, 2.6, 16), BZ, BZ + 1.2));
  const mounts = MOUNTS.map(() => solid(g));
  const pad = solid(g);
  const ribs = mk("path", { class: "nf lo" }, pad.g);

  const sp = { h: spring(REST.h), tx: spring(REST.tx), ty: spring(REST.ty) };
  let last = "";
  function draw() {
    const h = sp.h.x, tx = sp.tx.x, ty = sp.ty.x, key = [h, tx, ty].map((v) => v.toFixed(4)).join();
    if (key === last) return;
    last = key;
    const z = (x, y) => h + tx * x + ty * y;
    MOUNTS.forEach(([x, y], i) => put(mounts[i], prism(P, front, disc(x, y, 2.4, 14), null, BZ + 1.2, z(x, y) + 0.5)));
    const out = round(R);
    pad.sil.setAttribute("d", poly(hull(out.map(([x, y]) => P(x, y, z(x, y))).concat(out.map(([x, y]) => P(x, y, z(x, y) + TH))))));
    pad.cr.setAttribute("d", poly(round(R - 1.4).map(([x, y]) => P(x, y, z(x, y) + TH))));
    ribs.setAttribute("d", RIBS.map((r) => poly(round(r, 36).map(([x, y]) => P(x, y, z(x, y) + TH)))).join(""));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of Object.values(sp)) if (stepS(s, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);
  pad.sil.classList.add("hi");

  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], H0), d = Math.hypot(x, y);
      if (d < 90) {
        const f = clamp(1 - d / 90, 0.2, 1), ux = d > 1 ? x / d : 0, uy = d > 1 ? y / d : 0, slope = 0.22 * f;
        sp.h.t = H0 + amount * f; sp.tx.t = ux * slope; sp.ty.t = uy * slope;
        read.textContent = Math.round(f * 100) + "%";
        B.wake();
        return;
      }
    }
    sp.h.t = REST.h; sp.tx.t = REST.tx; sp.ty.t = REST.ty;
    read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { amount = v; }, destroy: bag.dispose };
}

hairline({
  name: "dentalvibrator",
  means: "A dental vibrator: its ribbed rubber platform shakes up off its mounts as the pointer nears, tipping toward it.",
  rules: [1, 3, 5, 8],
  range: [5, 10, 15],
  tour: [[200, 170], [255, 185], [150, 150], null],
  mount,
});
