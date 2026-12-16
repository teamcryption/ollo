/**
 * Mole trap: a scissor trap, two steel arms crossed on a pivot bolt, a coil
 * spring between the handles and a row of tines across each jaw. The pointer
 * is the mole: the nearer it comes, the further the jaws spring shut toward
 * it, on a spring, and the jaws go bright. At rest the trap stands set, jaws
 * open, the pivot bolt bright. The slider is how hard the spring snaps.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle) with a
 * falloff by distance; the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, unproj, rad, spring, stepS,
  disposer, flatDot, mk, place, pointer, register,
} = HL;

const PZ = 30, UP = 22, DN = 28, REST = 34, SHUT = 5;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.1);
  const s = Math.sin(rad(REST)), c = Math.cos(rad(REST));
  fit(C, [[-UP * s - 2, -9, PZ + UP * c + 3], [DN * s + 5, 9, PZ - DN * c - 2], [-DN * s - 5, -9, PZ - DN * c - 2], [UP * s + 2, 9, PZ + UP * c + 3]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const tube = (a, b, r, n = 10) => {
    const d = unit(sub(b, a)), z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = unit(cross(d, z)), v = cross(u, d), pts = [];
    for (const e of [a, b]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => e[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])))); }
    return poly(hull(pts));
  };
  // arm 0 stands on the far side (y −2), arm 1 on the near side (y +2)
  const arms = [-1, 1].map((sg) => {
    const grp = mk("g", {}, g);
    return { sg, y: sg * 2, arm: mk("path", { class: "sil" }, grp), handle: mk("path", { class: "sil" }, grp), jaw: mk("path", { class: "sil" }, grp) };
  });
  const coil = mk("path", { class: "nf sil" }, g);
  const bolt = flatDot(g, C, 2.2, "dot");
  place(bolt, P(0, 3, PZ));

  const phi = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = phi.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const sn = Math.sin(a), cs = Math.cos(a), ends = [];
    for (const m of arms) {
      // arm 0's handle is up-left and its jaw down-right; arm 1 mirrors it
      const top = [m.sg * UP * sn, m.y, PZ + UP * cs], bot = [-m.sg * DN * sn, m.y, PZ - DN * cs];
      ends.push(top);
      m.arm.setAttribute("d", tube(top, bot, 1.7));
      m.handle.setAttribute("d", tube([top[0], -7, top[2]], [top[0], 7, top[2]], 1.6));
      const tines = [tube([bot[0], -9, bot[2]], [bot[0], 9, bot[2]], 1.2)];
      for (const y of [-7, -2.3, 2.3, 7]) tines.push(tube([bot[0], y, bot[2]], [bot[0] + m.sg * 5, y, bot[2] - 1.5], 0.8, 6));
      m.jaw.setAttribute("d", tines.join(""));
    }
    // the coil between the handles, a little below them
    const pa = ends[0].map((v, j) => lerp(PZ * (j === 2), v, 0.62)), pb = ends[1].map((v, j) => lerp(PZ * (j === 2), v, 0.62)), pts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, w = (i / 28) * Math.PI * 14;
      pts.push(P(lerp(pa[0], pb[0], t), 2.6 * Math.cos(w), lerp(pa[2], pb[2], t) + 2.6 * Math.sin(w)));
    }
    coil.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => { const m = stepS(phi, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(over) {
    let f = 0;
    if (over) f = clamp(1.25 - Math.hypot(over[0], over[1]) / 40, 0, 1);
    phi.t = rad(lerp(REST, SHUT, f));
    for (const m of arms) m.jaw.classList.toggle("hi", !!over);
    bolt.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round(2 * lerp(REST, SHUT, f)) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.hypot(x, y) > 70 ? null : [x, y]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { phi.k = 100 * v; phi.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "moletrap",
  means: "A scissor mole trap: the nearer the pointer comes, the further its tined jaws spring shut toward it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[223, 272], [178, 252], [205, 228], null],
  mount,
});
