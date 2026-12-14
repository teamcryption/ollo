/**
 * Boomerang: a flat wooden returning boomerang, two rounded arms bent at an
 * elbow, each with a ridge along its top. The pointer is the throw: the
 * boomerang spins out on a curve to the pointer and hangs there turning on its
 * spin; when the pointer leaves it curves back round the other side to land
 * where it started. A dashed line marks the flight. At rest it lies at its
 * start, bright. The slider is how wide the flight loop bows.
 *
 * The pattern: which way it flies (out or home) is a 700ms tween on one loop
 * parameter; where it goes is a spring on the target; the hit is the flight's
 * plane, which never moves. The spin rides the loop, so it stops when it lands.
 */
const { Cam, clamp, fillet, fit, open, poly, proj, unproj, spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, register } = HL;

const Z = 10, H = [0, 0], REACH = 42, L = 50, W = 8, TH = Math.PI * 55 / 180, SPINS = 3, PHI = 0.5;
const a1 = [Math.cos(TH), Math.sin(TH)], a2 = [Math.cos(TH), -Math.sin(TH)], n1 = [-a1[1], a1[0]], n2 = [a2[1], -a2[0]];
const pt = (a, s, n, k) => [a[0] * s + n[0] * k - 15, a[1] * s + n[1] * k];
const E = W / Math.sin(TH);
const SHAPE = fillet([[-E - 15, 0], pt(a1, L, n1, W), pt(a1, L, n1, -W), [E - 15, 0], pt(a2, L, n2, -W), pt(a2, L, n2, W)], [4, 6.6, 6.6, 3, 6.6, 6.6], 5);
const RIDGE = [pt(a1, L - 5, n1, 0), [-15 + 1, 0], pt(a2, L - 5, n2, 0)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(REACH + 34) * Math.cos(a), (REACH + 34) * Math.sin(a), Z]); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const guide = mk("path", { class: "nf dash" }, g), base = mk("path", { class: "sil" }, g), top = mk("path", { class: "sil hi" }, g), ridge = mk("path", { class: "nf lo" }, g);
  const tx = spring(REACH), ty = spring(0);
  let u = tween(0), bow = 0.32 * value, over = null, key = "";

  /** The flight loop: out along one side of the line to the target, home along the other. */
  const at = (s) => {
    const dx = tx.x - H[0], dy = ty.x - H[1], f = Math.sin(Math.PI * s) ** 2, b = Math.sin(2 * Math.PI * s) * bow;
    return [H[0] + dx * f - dy * b, H[1] + dy * f + dx * b];
  };
  const lay = (pts, c, phi, z) => pts.map(([x, y]) => P(c[0] + x * Math.cos(phi) - y * Math.sin(phi), c[1] + x * Math.sin(phi) + y * Math.cos(phi), z));

  function draw(now) {
    const s = tval(u, now), k = [s, tx.x, ty.x].map((v) => v.toFixed(3)).join();
    if (k === key) return;
    key = k;
    const c = at(s), phi = PHI + s * SPINS * Math.PI * 2;
    base.setAttribute("d", poly(lay(SHAPE, c, phi, Z - 2.2)));
    top.setAttribute("d", poly(lay(SHAPE, c, phi, Z + 2.2)));
    ridge.setAttribute("d", open(lay(RIDGE, c, phi, Z + 2.2)));
    const loop = [];
    if (over) for (let i = 0; i <= 48; i++) { const q = at(i / 48); loop.push(P(q[0], q[1], Z)); }
    guide.setAttribute("d", loop.length ? open(loop) : "");
  }

  const B = register(stage, (dt, now) => {
    const a = stepS(tx, dt), b = stepS(ty, dt);
    if (tdone(u, now) && tval(u, now) >= 1) u = tween(0);
    draw(now);
    return a || b || !tdone(u, now);
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    if (over) { tx.t = over[0]; ty.t = over[1]; if (tval(u, now) < 0.01 || u.to !== 0.5) tset(u, 0.5, now, 0); }
    else if (tval(u, now) > 0) tset(u, 1, now, 0);
    read.textContent = over ? Math.round(320 + 6 * Math.hypot(over[0] - H[0], over[1] - H[1])) + " rpm" : "rest";
    key = ""; B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z), r = Math.hypot(x, y), k = Math.min(1, REACH / r);
      const d = Math.hypot(x - H[0], y - H[1]);
      over = r > REACH + 30 || d < 12 ? null : [x * k, y * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { bow = clamp(0.32 * v, 0.12, 0.5); key = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "boomerang",
  means: "A boomerang: it spins out on a curve to the pointer and, when the pointer leaves, curves back round to land.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[295, 188], [190, 109], [120, 200], null],
  mount,
});
