/**
 * Mridangam: a barrel drum lying on its side, laced from head to head, the
 * near head facing the viewer with its dark centre spot. As the pointer nears
 * the drum the head tightens: rings spread out from the spot and the pitch
 * climbs, on a spring. At rest the hoop is bright and one ring sits near the
 * spot. The slider is the reach.
 *
 * The pattern: a continuous field (terrain) on one part; the hit is on the
 * plane through the drum's axis, which never moves.
 */
const { Cam, clamp, fit, hull, lerp, open, poly, proj, unproj, spring, stepS, disposer, mk, pointer, register } = HL;

const L = 74, R0 = 21, RM = 27, ZC = 28, REST = 0.08;
const VA = Math.atan2(0.5, 0.612);
const rad = (x) => R0 + (RM - R0) * Math.cos((Math.PI * x) / L);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-L / 2 - 3, -RM, 0], [L / 2 + 3, RM, 0], [-L / 2 - 3, RM, 2 * RM], [L / 2 + 3, -RM, 2 * RM], [L / 2 + 3, RM, 0], [-L / 2 - 3, -RM, 2 * RM]], 200, 166);
  const P = proj(C);
  const ring = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const arc = (x, r, t0, t1, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const g = mk("g", {}, svg);

  // the shell: the hull of rings along the barrel, the far hoop first
  const st = [];
  for (let i = 0; i <= 12; i++) { const x = -L / 2 + (L * i) / 12; st.push(...ring(x, rad(x), 32)); }
  mk("path", { class: "sil", d: poly(hull(ring(-L / 2 - 1.5, R0 + 2).concat(ring(-L / 2 + 1, R0 + 2)))) }, g);
  mk("path", { class: "sil", d: poly(hull(st)) }, g);
  // the lacing: straps running head to head over the visible side, and the bulge's crease
  let lace = "";
  for (let k = 1; k <= 7; k++) {
    const t = VA - Math.PI / 2 + (Math.PI * k) / 8, pts = [];
    for (let i = 0; i <= 12; i++) { const x = -L / 2 + (L * i) / 12, r = rad(x) + 0.2; pts.push(P(x, r * Math.cos(t), ZC + r * Math.sin(t))); }
    lace += open(pts);
  }
  mk("path", { class: "nf lo", d: lace }, g);
  // the near head: a braided hoop, the skin, the dark spot and the rings on it
  const hoop = mk("path", { class: "sil hi", d: poly(hull(ring(L / 2 - 1, R0 + 2).concat(ring(L / 2 + 1.5, R0 + 2)))) }, g);
  mk("path", { class: "nf lo", d: open(arc(L / 2 - 1, R0 + 2, VA - Math.PI / 2, VA + Math.PI / 2)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(L / 2 + 1.5, R0)) }, g);
  const rip = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  mk("path", { class: "nf", d: poly(ring(L / 2 + 1.5, 6.5, 28)) }, g);

  const p = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(p.x * 200) / 200;
    if (v === last) return;
    last = v;
    rip.forEach((el, k) => el.setAttribute("d", poly(ring(L / 2 + 1.5, clamp(7.5 + (R0 - 9) * v * (k + 1) / 3, 7.5, R0 - 1.5), 36))));
  }
  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    p.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : Math.round(lerp(180, 520, t)) + "Hz";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], ZC);
      const d = Math.hypot(Math.max(0, Math.abs(x) - L / 2), Math.max(0, Math.abs(y) - RM)), R = 70 * reach;
      aim(d > R ? null : clamp(1 - d / R, 0.1, 1) ** 0.8);
    },
    leave: () => aim(null),
  }));
  hoop.classList.add("hi");
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mridangam",
  means: "A barrel drum on its side: as the pointer nears, its head tightens, rings spread from the spot and the pitch climbs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[266, 197], [223, 281], [183, 90], null],
  mount,
});
