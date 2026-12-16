/**
 * Twin lens reflex: an upright box camera with a lens board on its front, the
 * viewing lens stacked over the taking lens, a focus knob on its side and the
 * waist-level hood on top, a lid hinged at the back whose folding sides
 * spring up with it. The pointer's nearness to the camera is how far the hood pops open,
 * on a spring. At rest the hood stands ajar, bright. The slider is how quickly
 * it follows.
 *
 * The pattern: a continuous aim with a clamped reach; the hit is on the
 * camera's top plane, which never moves. Panels paint far to near.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 20, D = 24, H = 36, HX0 = 2, HX1 = 18, HY0 = 2, HY1 = 22, HH = 16, REST = 30, REACH = 44;
function tube(P, a, b, r0, r1 = r0, n = 28) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), len = Math.hypot(...d), w = d.map((x) => x / len);
  const t = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]];
  const ul = Math.hypot(...u); u = u.map((x) => x / ul);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j])));
  });
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), end: poly(ring(b, r1 * 0.62)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 5.0);
  fit(C, [[0, 0, 0], [W, D, 0], [W + 7, D / 2, 0], [10, D + 4, 18], [0, 0, H + HH], [W, D, H + HH], [W + 7, D / 2, 33]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the body, the lens board on its front, the focus knob on its side
  const [o, i] = rings(0, 0, W, D, 3, 1.2);
  put(solid(g), prism(P, front, o, i, 0, H));
  const [bo, bi] = rings(W - 1, 3, W + 2, D - 3, 1.2, 0.6);
  put(solid(g), prism(P, front, bo, bi, 3, H - 2));
  // the hood: the far side, the lid, the near side
  const panels = [0, 1, 2].map(() => mk("path", { class: "sil hi" }, g));
  for (const z of [11, 27]) {
    const t = tube(P, [W + 2, D / 2, z], [W + 7, D / 2, z], 6.4, 6);
    mk("path", { class: "sil", d: t.sil }, g);
    mk("path", { class: "nf lo", d: t.end }, g);
  }
  mk("path", { class: "sil", d: tube(P, [9, D, 20], [9, D + 4, 20], 4.4).sil }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = rad(sp.x);
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = HH * Math.cos(a), s = HH * Math.sin(a), z1 = H + s;
    const quads = [
      [[HX0, HY0, H], [HX1, HY0, H], [HX0 + c, HY0, z1]], // the far side, a folding wedge
      [[HX0, HY0, H], [HX0, HY1, H], [HX0 + c, HY1, z1], [HX0 + c, HY0, z1]], // the lid, hinged at the back
      [[HX0, HY1, H], [HX1, HY1, H], [HX0 + c, HY1, z1]], // the near side
    ];
    quads.forEach((q, k) => panels[k].setAttribute("d", poly(fillet(q.map((p) => P(...p)), q.map(() => 1.2), 3))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(x - W / 2, y - D / 2);
      if (d > REACH) { sp.t = REST; read.textContent = "rest"; }
      else { sp.t = 90 * clamp(1.25 - d / 30, 0.3, 1); read.textContent = Math.round(sp.t) + "°"; }
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  read.textContent = "rest";
  draw();
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tlrcamera",
  means: "A twin lens reflex camera: its waist-level hood springs open as the pointer comes near, and folds back as it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[191, 162], [198, 88], [205, 84], null],
  mount,
});
