/**
 * Bucket milker: a stainless milking pail, slightly flared, with a bead
 * round its wall, a yoke across its mouth carrying the pulsator and its two
 * hose spigots. The pointer's nearness is the milking: the milk rises in the
 * pail. At rest a little milk lies in the foot and the pulsator is bright;
 * while it fills, the milk's surface is. The slider is how full it gets.
 *
 * The pattern: a continuous level on a spring, read from the pointer's
 * distance to the pail's fixed centre on screen. The near wall is painted
 * over the milk, so the surface only shows inside the mouth.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 20, R1 = 25, H = 38, LIP = 1.4, REACH = 160, REST = 17, CAP = 30, YX = -13;
const rAt = (z) => lerp(R0, R1, z / H);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-R1, -R1, 0], [R1, R1, 0], [R1, -R1, 0], [-R1, R1, 0], [YX, -14, H + 22], [YX, 14, H + 22]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const foot = circ(R0, 64), mouth = circ(R1, 64), inner = circ(R1 - LIP, 64);
  const shell = poly(hull(ringAt(P, foot, 0).concat(ringAt(P, mouth, H))));

  // back to front: the pail, its mouth, the milk, the near wall over the milk, the yoke
  mk("path", { class: "sil", d: shell }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, inner, H)) }, g);
  const milk = mk("path", { class: "" }, g);
  const near = ringAt(P, run(inner, front), H).concat(ringAt(P, run(foot, front), 0).reverse());
  mk("path", { class: "fo", d: poly(near) }, g);
  mk("path", { class: "sil nf", d: shell }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(inner, front), H)) + open(ringAt(P, run(circ(rAt(H - 7), 64), front), H - 7)) }, g);
  const [yr, yi] = rings(YX - 3, -21, YX + 3, 21, 1.4, 0.6);
  put(solid(g), prism(P, front, yr, yi, H, H + 2.6));
  const [pr, pi] = rings(YX - 6, -6, YX + 6, 6, 3, 1.2);
  const puls = solid(g);
  put(puls, prism(P, front, pr, pi, H + 2.6, H + 12));
  // the two spigots, rising from the pulsator and bending out
  let sp2 = "";
  for (const s of [-1, 1]) {
    const pts = [[YX, s * 3, H + 12], [YX, s * 3, H + 16], [YX - 1, s * 6, H + 19], [YX - 3, s * 11, H + 20]].map((q) => P(...q));
    sp2 += open(pts);
  }
  mk("path", { class: "nf", d: sp2 }, g);

  const lv = spring(REST);
  let over = null, last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    milk.setAttribute("d", poly(ringAt(P, circ(rAt(h) - LIP, 64), h)));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(lv.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let h = REST, on = false;
    if (p) {
      const c = P(0, 0, H / 2), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < REACH) { on = true; h = lerp(REST + 4, top, clamp(1 - d / REACH, 0, 1)); }
    }
    lv.t = h;
    puls.sil.classList.toggle("hi", !on);
    milk.classList.toggle("hi", on);
    read.textContent = on ? Math.round((h / H) * CAP) + " l" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: (p) => { over = p; aim(p); }, leave: () => { over = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "bucketmilker",
  means: "A bucket milker pail with its pulsator on the yoke: the milk rises in the pail as the pointer nears.",
  rules: [1, 3, 5, 6],
  range: [28, 32, 35],
  tour: [[200, 170], [230, 200], [160, 120], null],
  mount,
});
