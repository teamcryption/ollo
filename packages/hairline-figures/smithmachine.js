/**
 * Smith machine: a platform with two upright rails, a header across their
 * tops, and a barbell carried on sleeves that slide up and down the rails,
 * a plate on each end. The pointer is the height the bar should reach: the
 * bar glides along the rails to it on a spring. At rest the bar is racked a
 * little under shoulder height, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous value (a spring); the pointer is read against
 * the bar's fixed line, which never moves.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 40, TOP = 118, BW = 60, LO = 24, HI = 96, REST = 58, PR = 16;
const sub = (a, b) => a.map((x, i) => x - b[i]);
function ring3(c, d, r, n) {
  const w = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, a = Math.cos(t) * r, b = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + a * u[j] + b * v[j]); });
}
function tube(P, a, b, r, n = 20) {
  const d0 = sub(b, a), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  return poly(hull(ring3(a, d, r, n).concat(ring3(b, d, r, n)).map((q) => P(...q))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-RX - 8, -28, 0], [RX + 8, 28, 0], [RX + 8, -28, 0], [-RX - 8, 28, 0], [-BW, 0, TOP + 8], [BW, 0, TOP + 8], [-BW, PR, LO - PR], [BW, PR, LO - PR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-RX - 8, -28, RX + 8, 28, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const path = (cls) => mk("path", { class: cls }, g);
  const stubL = path("sil"), plateL = path("sil"), faceL = path("nf lo");
  const rail = (x) => { const [r, i] = rings(x - 3, -3, x + 3, 3, 2, 0.8); put(solid(g), prism(P, front, r, i, 4, TOP)); };
  rail(-RX);
  const bar = path("sil hi"), sleeveL = solid(g);
  rail(RX);
  const sleeveR = solid(g);
  const [hr, hi] = rings(-RX - 6, -5, RX + 6, 5, 3, 1.2);
  put(solid(g), prism(P, front, hr, hi, TOP, TOP + 7));
  const plateR = path("sil"), faceR = path("nf lo"), stubR = path("sil");
  const [sr, si] = [rings(-5, -5, 5, 5, 2.5, 1), rings(-5, -5, 5, 5, 2.5, 1)];
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const z = Math.round(h.x * 100) / 100;
    if (z === last) return;
    last = z;
    stubL.setAttribute("d", tube(P, [-BW, 0, z], [-53, 0, z], 2.4));
    plateL.setAttribute("d", tube(P, [-53, 0, z], [-47, 0, z], PR, 36));
    faceL.setAttribute("d", poly(ring3([-47, 0, z], [1, 0, 0], 4, 16).map((q) => P(...q))));
    bar.setAttribute("d", tube(P, [-47, 0, z], [47, 0, z], 2));
    const sl = (x) => { const r = sr[0].map((q) => ({ ...q, u: q.u + x })), i = si[1].map((q) => ({ ...q, u: q.u + x })); return prism(P, front, r, i, z - 6, z + 6); };
    put(sleeveL, sl(-RX)); put(sleeveR, sl(RX));
    plateR.setAttribute("d", tube(P, [47, 0, z], [53, 0, z], PR, 36));
    faceR.setAttribute("d", poly(ring3([53, 0, z], [1, 0, 0], 11, 32).map((q) => P(...q))));
    stubR.setAttribute("d", tube(P, [53, 0, z], [BW, 0, z], 2.4));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, 0, 0), ex = P(1, 0, 0)[0] - o[0], fz = o[1] - P(0, 0, 1)[1];
  function aim(p) {
    let z = null;
    if (p) {
      const xw = (p[0] - o[0]) / ex;
      if (Math.abs(xw) < BW + 14) { const zz = (P(clamp(xw, -BW, BW), 0, 0)[1] - p[1]) / fz; if (zz > -12 && zz < TOP + 24) z = clamp(zz, LO, HI); }
    }
    h.t = z ?? REST;
    read.textContent = z == null ? "rest" : Math.round(z) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "smithmachine",
  means: "A Smith machine: the barbell glides up the two rails to the height of the pointer, plates and sleeves riding with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[228, 146], [124, 178], [276, 119], null],
  mount,
});
