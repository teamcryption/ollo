/**
 * Paper mill: one long paper machine, wet end to dry end. A vat of pulp, a
 * press, two decks of drying cylinders with the sheet threaded over and under
 * them, and a giant reel at the end. The pointer runs the machine: the farther
 * along it stands, the more paper has been made, the cylinders turn and the
 * reel grows. At rest the reel is part wound, bright. The slider is how big
 * the full reel gets.
 *
 * The pattern: one continuous value on a spring; the hit is the machine's
 * resting deck plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 14, Y1 = 60, CR = 10.5, LOW = 20, HIGH = 39, RX = 161, RZ = 33, RY = 64, REST = 0.2;
const DRY = [[54, LOW], [66, HIGH], [78, LOW], [90, HIGH], [102, LOW], [114, HIGH], [126, LOW]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let big = value, over = null;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-8, 0, -5], [196, 0, -5], [196, 78, -5], [-8, 78, -5], [60, Y0, 62], [RX, 10, 66]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const ringY = (x, z, r, y, n = 36) => circ(r, n).map((q) => P(x + q.u, y, z + q.v));
  const roll = (x, z, r) => { line(g, poly(hull([...ringY(x, z, r, Y0), ...ringY(x, z, r, Y1)])), "sil"); line(g, poly(ringY(x, z, r, Y1)), "nf"); };

  box(g, -8, 0, 196, 78, -5, 0, 4, 1.6);
  // the vat: an open tank of pulp with a lip and a ladder
  box(g, -2, 8, 30, 66, 0, 30, 4, 1.6);
  line(g, poly(rings(2.4, 12.4, 25.6, 61.6, 3, 1)[0].map((q) => P(q.u, q.v, 30))), "");
  line(g, [[9, 0], [18, 1]].map(([x, o]) => open(Array.from({ length: 25 }, (_, i) => P(x + 2 * Math.sin(i * 0.8 + o), 17 + i * 1.65, 30)))).join(""));
  line(g, seg(P(8, 66, 1), P(8, 66, 30)) + seg(P(16, 66, 1), P(16, 66, 30)) + [6, 12, 18, 24].map((z) => seg(P(8, 66, z), P(16, 66, z))).join(""), "nf");
  // the far frame, the sole plate, the press, and the sheet coming off the vat
  for (const x of [34, 84, 134]) box(g, x, 8, x + 4, 12, 0, 50, 1.2, 0.7);
  box(g, 32, 7, 140, 13, 50, 55, 1.6, 0.9);
  box(g, 34, Y0, 138, Y1 + 2, 0, 5, 2, 1);
  roll(40, 14, 6.5);
  roll(40, 29, 8);
  line(g, poly(ringY(40, 14, 2, Y1, 16)) + poly(ringY(40, 29, 2.4, Y1, 16)));
  // the dryers: the low deck first, then the high one, each with a turning spider
  const drums = [];
  for (const deck of [LOW, HIGH]) for (const [x, z] of DRY) if (z === deck) { roll(x, z, CR); drums.push({ x, z, s: line(g, "") }); }
  // the sheet's near edge, threaded under the low deck and over the high one
  const edge = [P(40, Y1, 21)];
  DRY.forEach(([x, z], k) => { for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12), s = k % 2 ? 1 : -1; edge.push(P(x + (CR + 0.9) * Math.cos(a), Y1, z + s * (CR + 0.9) * Math.sin(a))); } });
  line(g, open(edge), "nf");
  box(g, 34, Y1 + 6, 138, Y1 + 10, 0, 6, 1.4, 0.8);

  // the reel: far stand, wound paper on its spool, near stand
  line(g, poly(hull([...ringY(RX, RZ, 4, Y0 - 4, 20), P(RX - 12, Y0 - 4, 0), P(RX + 12, Y0 - 4, 0)])), "sil");
  const web = line(g, "", ""), reel = line(g, "", "sil hi"), cap = line(g, "", "nf hi"), lay = line(g, "");
  line(g, poly(hull([...ringY(RX, RZ, 3, Y1, 20), ...ringY(RX, RZ, 3, RY + 4, 20)])), "");
  line(g, poly(hull([...ringY(RX, RZ, 5, RY + 4, 24), ...ringY(RX - 7, 1.4, 1.4, RY + 4, 12), ...ringY(RX + 7, 1.4, 1.4, RY + 4, 12)])), "sil");
  line(g, poly(ringY(RX, RZ, 2.6, RY + 4, 18)));

  const v = spring(REST, { eps: 0.0005 });
  let drawn = "";
  function draw() {
    const key = v.x.toFixed(4) + "," + big;
    if (key === drawn) return;
    drawn = key;
    const r = lerp(9, big, clamp(v.x, 0, 1)), t = v.x * 3.9;
    for (const d of drums) d.s.setAttribute("d", [0, 1, 2].map((i) => { const a = t + (i * Math.PI) / 3, c = 8 * Math.cos(a), s = 8 * Math.sin(a); return seg(P(d.x - c, Y1, d.z + s), P(d.x + c, Y1, d.z - s)); }).join(""));
    web.setAttribute("d", poly([P(128, Y0 + 3, LOW + CR), P(128, Y1 - 1, LOW + CR), P(RX - 3, Y1 - 1, RZ + r), P(RX - 3, Y0 + 3, RZ + r)]));
    reel.setAttribute("d", poly(hull([...ringY(RX, RZ, r, Y0, 56), ...ringY(RX, RZ, r, Y1, 56)])));
    cap.setAttribute("d", poly(ringY(RX, RZ, r, Y1, 56)));
    lay.setAttribute("d", [0.85, 0.65].map((k) => poly(ringY(RX, RZ, r * k, Y1, 48))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(v, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim() {
    v.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 90) * 100 + " m";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp(unproj(C, p[0], p[1], RZ)[0] / RX, 0, 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (n) => { big = n; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "papermill",
  means: "A paper machine from pulp vat to reel: the farther along the pointer stands, the more paper winds onto the giant reel.",
  rules: [1, 3, 5, 8],
  range: [24, 31, 32.5],
  tour: [[140, 110], [200, 140], [264, 171], null],
  mount,
});
