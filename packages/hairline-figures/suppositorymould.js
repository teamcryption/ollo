/**
 * Suppository mould: a split metal block on a hinge pin, each half with a
 * row of five torpedo-shaped cavities cut into its inner face. The pointer,
 * laid on the table, is the angle the halves swing open to, on a spring,
 * each half turning about the pin away from the other. At rest the mould
 * stands a little open, its far half bright with its cavities showing. The
 * slider is how wide the halves may swing.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the
 * hit is the pointer's bearing from the fixed pin, on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 62, W = 11, H = 26, X0 = 3, REST = 22, XS = [13, 23, 33, 43, 53];
const rot = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ ...q, u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.8);
  const ex = [[0, -L - 2, 0], [0, L + 2, 0], [L + 3, -W, 0], [L + 3, W, 0], [L * 0.71, L * 0.71, 0], [L * 0.71, -L * 0.71, 0], [0, 0, H + 3]];
  fit(C, ex.concat(ex.map(([x, y]) => [x, y, H])), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pin = circ(2.6, 16), pinI = circ(1.6, 16);
  put(solid(g), prism(P, front, pin, pinI, 0, H + 3));

  const halves = [-1, 1].map((side) => {
    const [r, i] = side < 0 ? rings(X0, -W, X0 + L, 0, 3, 1.2) : rings(X0, 0, X0 + L, W, 3, 1.2);
    const el = solid(g), cav = mk("path", { class: "nf" }, el.g);
    return { side, r, i, el, cav };
  });

  const ph = spring(REST);
  let drawn = NaN;
  function draw() {
    const d = ph.x;
    if (d === drawn) return;
    drawn = d;
    for (const h of halves) {
      const a = (h.side * d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      put(h.el, prism(P, front, rot(h.r, a), rot(h.i, a), 0, H));
      const nx = -h.side * -s, ny = -h.side * c;
      if (nx + ny <= 0.05) { h.cav.setAttribute("d", ""); continue; }
      const at = (u, z) => P(u * c, u * s, z);
      let path = "";
      for (const xc of XS) {
        const pts = [at(xc - 3, H)];
        for (let k = 0; k <= 8; k++) { const t = Math.PI + (k / 8) * Math.PI; pts.push(at(xc + 3 * Math.cos(t), H - 11 + 8 * Math.sin(t))); }
        pts.push(at(xc + 3, H));
        path += open(pts);
      }
      h.cav.setAttribute("d", path);
    }
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  let side = -2;
  function aim(p) {
    let t = REST, sd = -1, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) < L + 30) { on = true; sd = y >= 0 ? 1 : -1; t = clamp((Math.atan2(Math.abs(y), x) * 180) / Math.PI, 4, reach); }
    }
    if (sd !== side) { side = sd; for (const h of halves) h.el.sil.classList.toggle("hi", h.side === sd); }
    ph.t = t;
    read.textContent = on ? Math.round(2 * t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "suppositorymould",
  means: "A split suppository mould on a hinge pin: the two halves swing open toward the pointer, showing their cavities.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 85],
  tour: [[196, 255], [287, 249], [120, 250], null],
  mount,
});
