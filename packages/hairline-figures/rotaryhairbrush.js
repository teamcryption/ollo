/**
 * Rotary hair brush: a hot-air styler lying with its cord swivel on the
 * counter, a round handle with a thumb switch, a collar, then the barrel
 * ringed with rows of bristles and a cool tip at the end. The pointer
 * nearing the barrel lowers it toward the counter and spins it: the bristle
 * rows turn about the barrel, further the faster, on a spring. At rest the
 * barrel is held up and still, the switch bright. The slider is the top
 * speed, in rpm.
 *
 * The pattern: a continuous lean and turn (spotlights' spring, on one
 * value); the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, rad, seg, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const BX = 76, B0 = 28, B1 = 4, AZ = 7.5;
const PARTS = [[-8, 0, 3.6, 3.6], [0, 48, 6.4, 7.5], [48, 54, 8.6, 8.6], [54, 98, 9.5, 9.5], [98, 102, 6, 4.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rmax = value;
  const C = Cam(45, 0.5, 3.7);
  const W = (x, y, z, b) => [x * Math.cos(b) - z * Math.sin(b), y, AZ + x * Math.sin(b) + z * Math.cos(b)];
  const ext = [];
  for (const b of [rad(B0), rad(B1)]) for (const [x, r] of [[-8, 4], [102, 14], [95, 14]]) for (const s of [-1, 1]) { ext.push(W(x, s * r, 0, b)); ext.push(W(x, 0, s * r, b)); }
  fit(C, ext, 200, 166);
  const P = proj(C), Q = (x, y, z, b) => P(...W(x, y, z, b));
  const unit = Math.hypot(...[0, 1].map((j) => P(0.7071, -0.7071, 0)[j] - P(0, 0, 0)[j]));
  const ring = (x, r, b, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return Q(x, r * Math.cos(t), r * Math.sin(t), b); });
  const g = mk("g", {}, svg);
  const els = PARTS.map((_, k) => mk("path", { class: "sil" }, g));
  const sw = mk("path", { class: "hi" }, g);
  const bands = mk("path", { class: "nf lo" }, g);
  const back = mk("path", { class: "nf lo" }, g), bristles = mk("path", { class: "nf lo" }, g);
  g.append(back, els[3], bristles, els[4]);
  const view = [0.612, 0.612, 0.5];

  const s = spring(0);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const b = rad(lerp(B0, B1, t)), spin = t * (rmax / 400);
    PARTS.forEach(([x0, x1, r0, r1], k) => els[k].setAttribute("d", poly(hull(ring(x0, r0, b).concat(ring(x1, r1, b))))));
    const c0 = Q(29, 0, 7.4, b), c1 = Q(37, 0, 7.6, b), pts = [];
    for (const c of [c0, c1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([c[0] + 1.8 * unit * Math.cos(a), c[1] + 1.8 * unit * Math.sin(a)]); }
    sw.setAttribute("d", poly(hull(pts)));
    // the collar's seams, the near half of each ring
    bands.setAttribute("d", [[48, 8.6], [54, 8.6]].map(([x, r]) => { const p = []; for (let i = 0; i <= 16; i++) { const a = rad(-60 + i * 12.5); p.push(Q(x, r * Math.cos(a), r * Math.sin(a), b)); } return "M" + p.map((q) => q.join(",")).join("L"); }).join(""));
    // bristle rows: those turned toward us over the barrel, those at its edge behind it
    let d = "", e = "";
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2 + spin, ny = Math.cos(a), nz = Math.sin(a);
      const f = -nz * Math.sin(b) * view[0] + ny * view[1] + nz * Math.cos(b) * view[2];
      if (f < -0.45) continue;
      let r = "";
      for (let x = 57; x <= 95; x += 4.75) r += seg(Q(x, 9.5 * ny, 9.5 * nz, b), Q(x, 13.5 * ny, 13.5 * nz, b));
      if (f >= 0) d += r; else e += r;
    }
    bristles.setAttribute("d", d);
    back.setAttribute("d", e);
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(Math.round(s.x * 1000) / 1000); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const on = x > -24 && x < 118 && Math.abs(y) < 36;
    const t = on ? lerp(0.2, 1, clamp(1 - Math.abs(x - BX) / 70, 0, 1)) : 0;
    s.t = t;
    sw.classList.toggle("hi", !on);
    els[3].classList.toggle("hi", on);
    read.textContent = on ? Math.round((t * rmax) / 50) * 50 + "rpm" : "rest";
    B.wake();
  }
  move([-999, -999]);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "rotaryhairbrush",
  means: "A rotary hair brush: the nearer the pointer to its barrel, the lower the barrel dips and the faster its bristle rows spin.",
  rules: [1, 3, 5, 8],
  range: [1200, 2400, 3600],
  tour: [[116, 180], [208, 226], [300, 271], null],
  mount,
});
