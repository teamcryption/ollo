/**
 * Tea firing pan: a brick stove with a fire mouth on its front, and an iron
 * wok set tilted into its top, a handful of leaves lying in the bowl. The
 * pointer's place across the stove is the heat: the leaves are tossed higher
 * out of the wok, toward its back. At rest they lift a little, the rim
 * bright. The slider is how high a toss can go.
 */
const { Cam, circ, clamp, fit, hull, poly, proj, rrect, spring, stepS, disposer, mk, pointer, register } = HL;
const R3 = (ring, z) => ring.map((q) => [q.u, q.v, z]);
const disc = (cx, cy, R, n = 36) => circ(R, n).map((q) => ({ u: q.u + cx, v: q.v + cy }));
const box = (x0, y0, x1, y1, r, z0, z1, b = 2) => { const a = rrect(x0, y0, x1, y1, r, 4); return { pts: R3(a, z0).concat(R3(a, z1)), cr: R3(rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(r - b, 0.5), 4), z1) }; };
const part = (parent, cls = "sil") => { const g = mk("g", {}, parent); return { g, s: mk("path", { class: cls }, g), c: mk("path", { class: "nf lo" }, g) }; };
const CX = 40, CY = 35, RZ = 33, RIM = 28, TILT = 0.1, REST = 0.3;
const tilt = ([x, y, z]) => [x, CY + (y - CY) * Math.cos(TILT), RZ + (z - RZ) - (y - CY) * Math.sin(TILT)];
const LEAF = [[-9, -5, 52], [6, -9, 66], [0, 6, 40], [12, 3, 58], [-13, 8, 34], [-3, -1, 74]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, 0], [80, 70, 0], [80, 0, 34], [0, 70, 34], [CX, CY - 12, RZ + 80], [0, 0, 34]], 200, 166);
  const P = proj(C), pr = (p) => P(...tilt(p));
  const g = mk("g", {}, svg);

  // the stove, with its fire mouth on the front-left face
  const st = part(g), sb = box(0, 0, 80, 70, 8, 0, 30, 2);
  st.s.setAttribute("d", poly(hull(sb.pts.map((p) => P(...p)))));
  st.c.setAttribute("d", poly(sb.cr.map((p) => P(...p))));
  const arch = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); arch.push(P(CX + 12 * Math.cos(a), 70, 9 + 8 * Math.sin(a))); }
  arch.push(P(CX - 12, 70, 2), P(CX + 12, 70, 2));
  mk("path", { class: "nf lo", d: poly([arch[arch.length - 1], ...arch.slice(0, 11), arch[arch.length - 2]]) }, st.g);

  // the wok: its rim, the inner lip and the bottom of the bowl
  const wok = part(g);
  wok.s.setAttribute("d", poly(R3(disc(CX, CY, RIM, 48), RZ).map(pr)));
  wok.c.setAttribute("d", poly(R3(disc(CX, CY, RIM - 3, 48), RZ - 1).map(pr)) + poly(R3(disc(CX, CY, 12, 32), RZ - 13).map(pr)));
  wok.s.classList.add("hi");

  const leaves = LEAF.map(() => mk("path", { class: "nf" }, g));
  const sp = spring(REST);
  let last = NaN;
  function render(v) {
    if (v === last) return;
    last = v;
    LEAF.forEach(([dx, dy, h], i) => {
      const t = clamp(v * reach, 0, 1), z = RZ - 11 + t * h, y = CY + dy - t * 16;
      const pts = circ(1, 14).map((q) => [CX + dx + q.u * 6 * Math.cos(i) - q.v * 3.2 * Math.sin(i), y + q.u * 6 * Math.sin(i) + q.v * 3.2 * Math.cos(i), z + q.u * 1.5]);
      leaves[i].setAttribute("d", poly(pts.map(pr)));
    });
  }
  render(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); render(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(CX, CY, 20);
  let on = null;
  function aim(v) {
    on = v;
    sp.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round(160 + 140 * v * reach) + "°C";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(Math.abs(sx - mid[0]) < 120 && Math.abs(sy - mid[1]) < 110 ? clamp((sx - mid[0] + 100) / 200, 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; render(sp.x); if (on !== null) aim(on); }, destroy: bag.dispose };
}

hairline({
  name: "teapanfirer",
  means: "A tea firing pan: an iron wok tilted in a brick stove; across the stove the heat rises and the leaves toss higher.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[130, 150], [205, 145], [275, 150], null],
  mount,
});
