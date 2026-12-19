/**
 * Violet ray: a high-frequency wand lying on its side, a long handle with a
 * regulator knob on top, a metal collar and a glass mushroom electrode with
 * the inner wire showing, the cord trailing from the back. The pointer's
 * place along the wand sets the power: toward the glass, more sparks leap
 * from the electrode and reach further. At rest it hums low, a few short
 * sparks, the glass bright. The slider is how far the sparks can reach.
 *
 * The pattern: one continuous value on a spring; the hit is on a fixed plane
 * through the wand's axis.
 */
const { Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const AZ = 9, X0 = -62, REST = 0.45, NS = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 30 * value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-84, -12, 0], [68, 22, 0], [-82, 28, 0], [68, -22, 34], [44, 0, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A ring of screen points round the x axis at x, radius r. */
  const ring = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), AZ + r * Math.sin(t)); });
  /** A body turned on the x axis from a profile of [x, r]; the near (+x) end is the crease. */
  function lathe(parent, prof, cls) {
    const s = solid(parent), all = prof.flatMap(([x, r]) => ring(x, r)), [ex, er] = prof[prof.length - 1];
    s.sil.setAttribute("d", poly(hull(all)));
    s.cr.setAttribute("d", poly(ring(ex - 0.4, Math.max(er - 1, 1))));
    if (cls) s.sil.classList.add(cls);
    return s;
  }

  // the cord, trailing on the ground behind the handle
  mk("path", { class: "nf", d: open([[X0, 0, AZ - 1], [-68, 1, 5], [-74, 5, 1.5], [-79, 14, 0], [-81, 27, 0]].map((p) => P(...p))) }, g);
  // the handle, a little fuller toward the front, and its regulator knob
  const hd = lathe(g, [[X0, 4.5], [X0 + 3, 6.6], [4, 7.6], [10, 7.2]]);
  const rib = (x, r) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = -0.9 + (i / 16) * Math.PI; pts.push(P(x, r * Math.cos(t), AZ + r * Math.sin(t))); } return open(pts); };
  mk("path", { class: "nf lo", d: [-22, -17, -12, -7].map((x) => rib(x, 7.45)).join("") }, hd.g);
  const kn = circ(2.8, 16).map((q) => ({ ...q, u: q.u - 44 })), ki = circ(1.8, 16).map((q) => ({ ...q, u: q.u - 44 }));
  put(solid(g), prism(P, front, kn, ki, AZ + 6.4, AZ + 10.5));
  // the collar, then the glass electrode: a neck and a mushroom bulb
  lathe(g, [[10, 6.2], [17, 6.2], [18, 4]]);
  const glass = lathe(g, [[18, 3], [27, 3], [31, 6.6], [35, 9], [40, 9], [42.5, 6.5]], "hi");
  mk("path", { class: "nf lo", d: open([P(19, 0, AZ), P(36, 0, AZ)]) + open(ring(36, 2.2, 12).concat([ring(36, 2.2, 12)[0]])) }, g);

  // the sparks: zigzags from the bulb's face, more and longer with power
  const sparks = Array.from({ length: NS }, (_, i) => ({ i, a: -0.35 + (i / (NS - 1)) * (Math.PI + 0.7), k: 0.65 + 0.35 * ((i * 37) % 7) / 6, el: mk("path", { class: "nf lo" }, g) }));
  const pw = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(pw.x * 400) / 400;
    if (v === last) return;
    last = v;
    for (const s of sparks) {
      const on = v > (s.i / NS) * 0.85, L = on ? clamp((0.25 + v) * reach * s.k, 0, 34) : 0;
      if (L < 1.5) { s.el.setAttribute("d", ""); continue; }
      const c = Math.cos(s.a), sn = Math.sin(s.a), o = [41.5, 5 * c, AZ + 5 * sn], d = [1, 0.9 * c, 0.9 * sn], dn = Math.hypot(...d);
      const pts = [0, 0.33, 0.66, 1].map((t, j) => { const w = j === 1 ? 2.2 : j === 2 ? -2.2 : 0; return P(o[0] + (d[0] / dn) * L * t, o[1] + (d[1] / dn) * L * t - sn * w, o[2] + (d[2] / dn) * L * t + c * w); });
      s.el.setAttribute("d", open(pts));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(pw, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], AZ);
      if (x > -92 && x < 72 && Math.abs(y) < 36) t = clamp((x - X0) / 104, 0.05, 1);
    }
    pw.t = t ?? REST;
    glass.sil.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(t * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = 30 * v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "violetray",
  means: "A violet ray wand: the nearer the pointer is to the glass, the more sparks leap from the electrode, and the further they reach.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[150, 150], [220, 162], [285, 165], null],
  mount,
});
