/**
 * Kitchen torch: a butane canister on a wide foot, a round head on its neck
 * with a gas knob behind, a finger trigger under it and a long nozzle with a
 * flared tip; and the flame out of the tip, an outer plume and an inner cone.
 * The pointer pulls the trigger: the further right it goes along the nozzle,
 * the harder the pull, and the flame lengthens. At rest a short flame burns,
 * bright. The slider is how quickly the flame follows.
 *
 * The pattern: a continuous value (a spring) on the pointer's screen x, which
 * never moves with the drawing.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const U = [Math.SQRT1_2, -Math.SQRT1_2, 0], HZ = 50, TIP = 27, LMIN = 7, LMAX = 44, REST = 0.3;
const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const W = (a, z) => [a * U[0], a * U[1], z];
function disc(P, c, d, r, n = 24) {
  const u = nz(cr3(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cr3(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(k(0), k(1), k(2)); });
}
const rod = (P, a, b, r0, r1 = r0) => { const d = nz(b.map((x, j) => x - a[j])); return poly(hull(disc(P, a, d, r0).concat(disc(P, b, d, r1)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [W(-14, 0), [13, 13, 0], [-13, -13, 0], W(-14, HZ + 7), W(TIP + LMAX + 2, HZ + 6), W(TIP + LMAX + 2, HZ - 6)], 200, 168);
  const P = proj(C), front = facing(C), Pw = (a, z) => P(...W(a, z));
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(13, 48), circ(12, 48), 0, 4));
  put(solid(g), prism(P, front, circ(9, 48), circ(8, 48), 4, 38));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(9, 48), front), 30)) }, g);
  const neck = solid(g);
  put(neck, { sil: poly(hull(ringAt(P, circ(8.5, 32), 38).concat(ringAt(P, circ(4.5, 32), HZ - 4)))), crease: "" });
  mk("path", { class: "sil", d: rod(P, W(-12, HZ), W(-9.5, HZ), 3.6) }, g);
  mk("path", { class: "sil", d: rod(P, W(-9.5, HZ), W(9, HZ), 6.5, 6) }, g);
  mk("path", { class: "nf lo", d: poly(disc(P, W(9, HZ), U, 4.6)) }, g);
  const trig = mk("path", { class: "sil" }, g);
  mk("path", { class: "sil", d: rod(P, W(9, HZ), W(TIP - 3, HZ), 2.4) }, g);
  mk("path", { class: "sil", d: rod(P, W(TIP - 4, HZ), W(TIP, HZ), 3.2) }, g);
  const flame = mk("path", { class: "nf hi" }, g), core = mk("path", { class: "nf lo" }, g);
  const kv = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const p = spring(REST, kv(value));
  let last = NaN, over = false;
  const plume = (L, w) => fillet([[0, w * 0.75], [L * 0.3, w], [L, 0], [L * 0.3, -w], [0, -w * 0.75]], [0.8, w * 0.8, 0.6, w * 0.8, 0.8], 4);
  function draw() {
    if (p.x === last) return;
    last = p.x;
    const L = lerp(LMIN, LMAX, p.x);
    flame.setAttribute("d", poly(plume(L, 4.2).map(([a, h]) => Pw(TIP + 0.5 + a, HZ + h))));
    core.setAttribute("d", poly(plume(L * 0.42, 1.9).map(([a, h]) => Pw(TIP + 0.5 + a, HZ + h))));
    const b = (lerp(60, 100, p.x) * Math.PI) / 180;
    trig.setAttribute("d", rod(P, W(5, HZ - 5), W(5 + 9 * Math.cos(b), HZ - 5 - 9 * Math.sin(b)), 1.8, 1.4));
  }
  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(); return m; });
  bag.add(B.unregister);
  const x0 = Pw(TIP, HZ)[0], x1 = Pw(TIP + LMAX, HZ)[0];
  function pull(v) {
    p.t = v;
    read.textContent = over ? Math.round(lerp(LMIN, LMAX, v) * 2.5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      over = q[0] > x0 - 120;
      pull(over ? clamp((q[0] - x0 + 10) / (x1 - x0), 0.05, 1) : REST);
    },
    leave: () => { over = false; pull(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { Object.assign(p, kv(v)); }, destroy: bag.dispose };
}

hairline({
  name: "kitchentorch",
  means: "A kitchen blowtorch: the further right the pointer goes, the harder the trigger is pulled and the longer the flame.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[332, 94], [250, 100], [377, 94], null],
  mount,
});
