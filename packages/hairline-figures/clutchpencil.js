/**
 * Clutch pencil: a long round barrel lying on its side, a push button at the
 * back, a pocket clip, a knurled grip, a tapered nose with its jaws, and the
 * lead. The pointer says how far the lead should reach along the pencil's
 * axis: the button clicks in and the lead slides out to it, on a spring. At
 * rest a short stub of lead shows and the button's end is bright.
 * The slider is how quickly the lead follows.
 *
 * The pattern: a continuous reach on one axis; the hit is on the fixed plane
 * through the barrel's axis.
 */
const {
  clamp, Cam, fit, hull, lerp, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 4.5, Z = R, NOSE = 116, LMAX = 46, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-2, -R, 0], [NOSE + LMAX, R, 0], [-2, R, 2 * R + 3], [NOSE + LMAX, -R, 2 * R]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const ring = (x, r, zc = Z, n = 28) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, r * Math.cos(a), zc + r * Math.sin(a)); });
  const tubeD = (x0, x1, r0, r1, zc = Z) => poly(hull(ring(x0, r0, zc).concat(ring(x1, r1, zc))));
  const tube = (x0, x1, r0, r1, cls = "sil", zc = Z) => mk("path", { class: cls, d: tubeD(x0, x1, r0, r1, zc) }, g);

  // back to front along x: the button, the barrel and its clip, the grip, the nose
  const btn = mk("path", { class: "sil" }, g);
  tube(8, 70, R, R);
  tube(14, 46, 1.1, 1.1, "sil", 2 * R + 1.4);
  mk("path", { class: "nf lo", d: poly(ring(46, 1.1, 2 * R + 1.4, 16)) }, g);
  tube(70, 100, R + 0.3, R + 0.3);
  const knurl = [];
  for (let x = 74; x <= 96; x += 4.4) knurl.push(poly(ring(x, R + 0.3)));
  mk("path", { class: "nf lo", d: knurl.join("") }, g);
  tube(100, NOSE - 3, R + 0.3, 1.9);
  tube(NOSE - 3, NOSE, 1.9, 1.4);
  const lead = mk("path", { class: "sil" }, g);
  const dotEl = mk("circle", { r: 2.2, class: "dot" }, g);

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, on = false;
  function draw() {
    const L = Math.round(s.x * 50) / 50;
    if (L === last) return;
    last = L;
    const push = lerp(0, 3.2, (L - 3) / (LMAX - 3)), b0 = push - 0.5, b1 = 8;
    btn.setAttribute("d", tubeD(b0, b1, R - 0.8, R - 0.8));
    const bp = P(b0 + 0.2, 0, Z);
    dotEl.setAttribute("cx", bp[0]); dotEl.setAttribute("cy", bp[1]);
    lead.setAttribute("d", tubeD(NOSE, NOSE + L, 0.9, 0.9));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(L) {
    on = L !== null;
    s.t = on ? L : REST;
    lead.classList.toggle("hi", on);
    dotEl.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round(L * 0.5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z);
      aim(Math.abs(y) > 30 || x < -10 || x > NOSE + LMAX + 24 ? null : clamp(x - (NOSE - 6), 3, LMAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "clutchpencil",
  means: "A clutch pencil on its side: point along its axis and the button clicks in as the lead slides out to meet the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 145], [290, 211], [349, 241], null],
  mount,
});
