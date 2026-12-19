/**
 * Totora reed boat: a Titicaca balsa, two long bundles of reed lashed side by
 * side, each tapering to a curled horn at the prow and a lower curl at the
 * stern, bound with cord every few hand-widths. The pointer is where the boat
 * looks: the nearer it comes to the prow, the higher the prow curls, and the
 * hull pitches up and bobs on its spring. At rest the prow is half curled and
 * its near horn is bright. The slider is how quickly the boat follows.
 *
 * The pattern: a continuous lift (terrain's spring, on one curl); the hit is
 * on the water's plane, which never moves.
 */
const { Cam, clamp, fit, lerp, open, poly, proj, seg, unproj, spring, stepS, disposer, mk, pointer, register } = HL;

const N = 26, STEP = 3.1, HX = [Math.SQRT1_2, -Math.SQRT1_2], SX = [Math.SQRT1_2, Math.SQRT1_2], OFF = 9.5, REST = 0.55;

/** A tube seen from anywhere: the projected centreline widened by w on screen, capped round. */
function ribbon(pts, ws) {
  const n = pts.length, L = [], R = [], tan = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; tan.push([tx, ty]);
    L.push([pts[i][0] - ty * ws[i], pts[i][1] + tx * ws[i]]); R.push([pts[i][0] + ty * ws[i], pts[i][1] - tx * ws[i]]);
  }
  const cap = (p, t, w, a0) => Array.from({ length: 5 }, (_, k) => { const th = a0 - (k + 1) * Math.PI / 6; return [p[0] + w * Math.cos(th), p[1] + w * Math.sin(th)]; });
  const ae = Math.atan2(tan[n - 1][1], tan[n - 1][0]) + Math.PI / 2, as = Math.atan2(tan[0][1], tan[0][0]) - Math.PI / 2;
  return { L, R, d: poly(L.concat(cap(pts[n - 1], 0, ws[n - 1], ae), R.slice().reverse(), cap(pts[0], 0, ws[0], as))) };
}

/** One half of a bundle's spine in (h, z), walked from the middle outward with a curl that grows to the tip. */
function half(dir, curl) {
  const out = [];
  let h = 0, z = 9, a = 0;
  for (let i = 0; i <= N; i++) {
    out.push([h, z, i]);
    a += curl * 0.012 * i * i / N;
    h += dir * STEP * Math.cos(a); z += STEP * Math.sin(a);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.1, C = Cam(45, 0.5, S);
  const ext = [];
  for (const c of [0.3, 1.15]) for (const q of half(1, c).concat(half(-1, 0.6))) for (const s of [-OFF - 11, OFF + 11]) ext.push([HX[0] * q[0] + SX[0] * s, HX[1] * q[0] + SX[1] * s, q[1] + 8]);
  fit(C, ext, 200, 170);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const bundles = [-OFF, OFF].map((s) => {
    const grp = mk("g", {}, g);
    return { s, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) };
  });
  const rise = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    if (Math.abs(rise.x - last) < 1e-4) return;
    last = rise.x;
    const pitch = (rise.x - REST) * 0.12;
    const bow = half(1, rise.x), stern = half(-1, 0.6);
    const spine = stern.slice(1).reverse().concat(bow).map(([h, z, i]) => [h * Math.cos(pitch) - (z - 9) * Math.sin(pitch), 9 + (z - 9) * Math.cos(pitch) + h * Math.sin(pitch), i]);
    for (const b of bundles) {
      const pts = spine.map(([h, z]) => P(HX[0] * h + SX[0] * b.s, HX[1] * h + SX[1] * b.s, z));
      const ws = spine.map(([, , i]) => (1.3 + 9.5 * (1 - Math.pow(i / N, 1.5))) * S);
      const r = ribbon(pts, ws);
      b.sil.setAttribute("d", r.d);
      let bands = "";
      for (let i = 4; i < pts.length - 3; i += 5) bands += seg(r.L[i], r.R[i]);
      const mid = pts.map((p, i) => [p[0] * 0.5 + r.L[i][0] * 0.5, p[1] * 0.5 + r.L[i][1] * 0.5]).slice(3, -3);
      b.cr.setAttribute("d", bands + open(mid));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(rise, dt); draw(); return m; });
  bag.add(B.unregister);

  function show(t) {
    rise.t = t;
    bundles[1].sil.classList.toggle("hi", true);
    read.textContent = over ? Math.round(t * 155) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), h = x * HX[0] + y * HX[1], s = x * SX[0] + y * SX[1];
      over = Math.abs(h) < 110 && Math.abs(s) < 60;
      show(over ? lerp(0.3, 1.15, clamp((h + 80) / 160, 0, 1)) : REST);
    },
    leave: () => { over = false; show(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  show(REST);
  return { set: (v) => { rise.k = 100 * v; rise.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "totoraboat",
  means: "A reed boat of two lashed bundles: its prow curls higher the nearer the pointer comes to it, and the hull pitches to follow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[309, 172], [200, 180], [110, 186], null],
  mount,
});
