/**
 * Marlinspike: a length of laid rope lying on the ground, its strands showing
 * as slanted lumps along it, and a long tapered spike with a round knob,
 * leaning in with its point at the lay. The pointer's height drives the spike:
 * lower goes deeper, and the strands either side of the point open apart,
 * falling off with distance, on a spring. At rest the point just touches and
 * the spike is bright; driven, the opened strands are. The slider is the
 * spring.
 *
 * The pattern: a continuous depth (terrain's spring, on one value); the hit
 * maps the pointer's screen y against the spike's fixed travel.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const N = 16, SP = 5.8, RZ = 8, A = 7.4, Bw = 4.4, LEN = 70, REST = 0.12;
const T = norm([1, -0.3, 0.5]), AX = norm([-0.35, -0.45, 1]);
function norm(v) { const n = Math.hypot(...v); return v.map((x) => x / n); }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function basis(d) { const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [u, cross(d, u)]; }

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const tip = (dp) => [0, 0, RZ + 3 - dp];
  const at = (p, s) => p.map((x, j) => x + AX[j] * s);
  fit(C, [[-50, -9, 0], [50, 9, 0], [50, -9, 0], [-50, 9, 0], at(tip(2), LEN), at(tip(14), LEN)], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const [n1, n2] = basis(T), [a1, a2] = basis(AX);
  const xs = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * SP);
  const lumps = xs.map((x) => ({ x, el: null }));
  lumps.forEach((l, i) => { if (i < N / 2) l.el = mk("path", { class: "sil" }, g); });
  const spike = mk("g", {}, g), shaft = mk("path", { class: "sil" }, spike), knob = mk("path", { class: "sil" }, spike), kcr = mk("path", { class: "nf lo" }, spike);
  lumps.forEach((l, i) => { if (i >= N / 2) l.el = mk("path", { class: "sil" }, g); });

  function lump(cx) {
    const pts = [];
    for (let v = 0; v <= 6; v++) for (let u = 0; u < 14; u++) {
      const a = (u / 14) * Math.PI * 2, b = (v / 6) * Math.PI, ca = Math.cos(a) * Math.sin(b) * Bw, sa = Math.sin(a) * Math.sin(b) * Bw;
      pts.push(P(...[0, 1, 2].map((j) => [cx, 0, RZ][j] + T[j] * A * Math.cos(b) + n1[j] * ca + n2[j] * sa)));
    }
    return poly(hull(pts));
  }
  const ring = (c, s, r) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, p = at(c, s); return P(...p.map((x, j) => x + r * (Math.cos(a) * a1[j] + Math.sin(a) * a2[j]))); });

  const d = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    const tr = Math.round(t * 1000) / 1000;
    if (tr === last) return;
    last = tr;
    const gap = 0.4 + 5.6 * tr, c = tip(2 + 12 * tr);
    lumps.forEach((l) => l.el.setAttribute("d", lump(l.x + Math.sign(l.x) * gap * Math.exp(-((l.x / 16) ** 2)))));
    shaft.setAttribute("d", poly(hull(ring(c, 0, 0.4).concat(ring(c, 52, 3.6)))));
    knob.setAttribute("d", poly(hull(ring(c, 52, 4).concat(ring(c, 55, 5), ring(c, 63, 5), ring(c, 67, 3.4)))));
    kcr.setAttribute("d", open(ring(c, 58, 4.4).slice(4, 17)));
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(d.x); return m; });
  bag.add(B.unregister);

  const yTop = P(...at(tip(2), 55))[1], yBot = P(0, 0, RZ)[1], cx = P(0, 0, RZ)[0];
  const mid = [Math.floor((N - 1) / 2), Math.ceil((N - 1) / 2)];
  function set(t) {
    const on = t !== null;
    d.t = on ? t : REST;
    lumps.forEach((l, i) => l.el.classList.toggle("hi", on && mid.includes(i)));
    shaft.classList.toggle("hi", !on); knob.classList.toggle("hi", !on);
    read.textContent = on ? Math.round((0.4 + 5.6 * t) * 2) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(Math.abs(sx - cx) > 120 || sy < yTop - 20 || sy > yBot + 40 ? null : clamp((sy - yTop) / (yBot - yTop), 0, 1)),
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "marlinspike",
  means: "A marlinspike over a laid rope: the pointer drives the spike into the lay and the strands either side open apart.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [200, 190], [200, 160], null],
  mount,
});
