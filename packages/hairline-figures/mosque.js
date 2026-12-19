/**
 * Mosque: a square prayer hall under a ribbed dome on a drum, with a pointed
 * arch porch, small corner domes and two minarets on their own pedestals at
 * the ends of the terrace. The minaret nearer the pointer rises out of its
 * pedestal while the far one sinks, and the read-out is its height. At rest
 * the left one stands taller, bright. The slider is the reach.
 *
 * The pattern: one continuous number shared by two parts (seesaw).
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 24, MID = 30, PED = 15, LOW = 12, HIGH = 62, T = 3;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.04);
  fit(C, [[-19, 79, -T], [79, -19, -T], [79, 79, -T], [-10, 70, PED + HIGH + 24], [70, -10, PED + HIGH + 24]], 200, 165);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);

  /** A pointed arch on a face: q(a, z) is the face, c its middle, w half its width. */
  const arch = (q, c, w, z0, h) => {
    const side = (s) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = (i / 8) * Math.PI / 2; return q(c + s * w * Math.max(0, Math.cos(t)) ** 0.8, z0 + h - w * 1.3 + w * 1.3 * Math.sin(t) ** 1.25); });
    return poly([q(c - w, z0), ...side(-1), ...side(1).reverse(), q(c + w, z0)]);
  };
  /** A dome, its ribs and a ball finial, standing at z. */
  function dome(x, y, r, h, z, ribs) {
    const prof = [[0.95, 0], [1, 0.16], [0.97, 0.34], [0.86, 0.54], [0.66, 0.74], [0.4, 0.89], [0.14, 0.98], [0.03, 1.06]], pts = [];
    for (const [a, b] of prof) pts.push(...ringAt(P, disc(x, y, r * a, 36), z + h * b));
    const tip = z + h * 1.04, k = 1.6 + r * 0.06, [cx, cy] = P(x, y, tip + r * 0.3 + 3);
    line(seg(P(x, y, tip), P(x, y, tip + r * 0.3 + 2)), "nf");
    line(poly(hull(pts)), "sil");
    for (const deg of ribs) line(open(prof.map(([a, b]) => P(x + r * a * Math.cos(deg * Math.PI / 180), y + r * a * Math.sin(deg * Math.PI / 180), z + h * b))));
    mk("ellipse", { cx, cy, rx: k, ry: k }, g);
  }

  box(-19, -19, 79, 79, 6, 1.8, -T, 0);
  const towers = [[70, -10], [-10, 70]].map(([x, y]) => {
    const grp = mk("g", {}, g), el = {};
    for (const k of ["shaft", "gal", "top", "cap", "ball"]) el[k] = line("", k === "shaft" || k === "cap" ? "sil" : "", grp);
    el.ring = line("", "nf lo", grp);
    const p = box(x - 7.5, y - 7.5, x + 7.5, y + 7.5, 1.5, 1.2, 0, PED, grp);
    line(arch((a, z) => P(x + a, y + 7.5, z), 0, 3, 0, 10) + arch((a, z) => P(x + 7.5, y - a, z), 0, 3, 0, 10), "nf lo", p.g);
    return { x, y, el, h: spring(0), last: NaN };
  });

  box(0, 0, 60, 60, 2, 1.8, 0, H);
  for (const c of [12, 30, 48]) line(arch((a, z) => P(60, a, z), c, 5, 4, 15));
  for (const c of [7, 53]) line(arch((a, z) => P(a, 60, z), c, 3.6, 4, 13));
  dome(8, 8, 5.5, 7, H, []);
  put(solid(g), prism(P, front, disc(MID, MID, 21.5, 44), disc(MID, MID, 20, 44), H, H + 6));
  let d = "";
  for (let a = -30; a <= 120; a += 15) { const c = Math.cos(a * Math.PI / 180) * 21.5, s = Math.sin(a * Math.PI / 180) * 21.5; d += seg(P(MID + c, MID + s, H + 1.5), P(MID + c, MID + s, H + 4.5)); }
  line(d);
  dome(MID, MID, 21, 23, H + 6, [-25, 5, 32, 58, 85, 115]);
  for (const [x, y] of [[52, 8], [8, 52], [52, 52]]) dome(x, y, 5.5, 7, H, []);
  box(15, 60, 45, 70, 1, 1.2, 0, H + 5);
  box(17, 70, 43, 75, 1, 0.8, 0, 2);
  const q = (a, z) => P(a, 70, z);
  line(arch(q, MID, 10.5, 2, 23), "nf");
  line(arch(q, MID, 5.5, 2, 15));

  function draw(m, h) {
    if (h === m.last) return;
    m.last = h;
    const { x, y, el } = m, z = PED + h, at = (r, zz) => ringAt(P, disc(x, y, r), zz);
    el.shaft.setAttribute("d", poly(hull(at(5, PED - 2).concat(at(4.3, z)))));
    el.gal.setAttribute("d", poly(hull(at(4.6, z - 2).concat(at(7, z + 1), at(7, z + 4)))));
    el.ring.setAttribute("d", poly(at(5.8, z + 4)));
    el.top.setAttribute("d", poly(hull(at(3.3, z + 4).concat(at(3.3, z + 12)))));
    el.cap.setAttribute("d", poly(hull(at(4.4, z + 12).concat(at(0.3, z + 21)))));
    el.ball.setAttribute("d", poly(hull(at(1.1, z + 21.5).concat(at(1.1, z + 23)))));
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const m of towers) { if (stepS(m.h, dt)) moving = true; draw(m, m.h.x); }
    return moving;
  });
  bag.add(B.unregister);

  const xs = towers.map((m) => P(m.x, m.y, 0)[0]);
  function aim(p) {
    const t = p ? clamp((p[0] - xs[1]) / (xs[0] - xs[1]), 0, 1) : 0, a = LOW + (HIGH - LOW) * reach;
    const hs = p ? [lerp(LOW, a, t), lerp(a, LOW, t)] : [25, 47], on = t > 0.5 ? 0 : 1;
    towers.forEach((m, k) => { m.h.t = hs[k]; for (const e of [m.el.shaft, m.el.cap]) e.classList.toggle("hi", k === on); });
    read.textContent = p ? Math.round(PED + hs[on] + 21) + " m" : "rest";
    B.wake();
  }
  aim(null);
  for (const m of towers) m.h.x = m.h.t;
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mosque",
  means: "A domed prayer hall between two minarets: the one nearer the pointer rises from its pedestal while the other sinks.",
  rules: [1, 3, 5, 9],
  range: [0.5, 0.9, 1],
  tour: [[315, 128], [85, 150], [230, 150], null],
  mount,
});
