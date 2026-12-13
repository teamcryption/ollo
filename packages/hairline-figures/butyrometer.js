/**
 * Butyrometer: the glass tube a dairy reads milk fat with, a pear-shaped bulb
 * on a stopper with a long graduated stem above it. The pointer, held over the
 * tube, is the reading: the fat column in the stem rises up the scale toward
 * it on a spring. At rest the column stands at 3.6%, bright. The slider is how
 * quickly the column follows (a stiffer or softer spring).
 *
 * The pattern: a continuous level (terrain's spring) read from the pointer's
 * height against the tube's fixed screen line.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 52, Z1 = 120, TOP = 128, RS = 7, REST = 3.6;
const w = (u, z) => [u * 0.7071, -u * 0.7071, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-22, -22, 0], [22, 22, 0], [22, -22, 0], [-22, 22, 0], [0, 0, TOP + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(7.5, 24), circ(6.3, 24), 0, 9));
  const pts = [];
  for (const [r, z] of [[8, 9], [15, 13], [21, 21], [21, 30], [17, 38], [11, 44], [RS, 48]]) pts.push(...ringAt(P, circ(r, 40), z));
  mk("path", { d: poly(hull(pts)), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, circ(16, 40), 38)).replace(/Z$/, ""), class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(RS, 32), circ(RS - 1.2, 32), 45, TOP));
  let ticks = "";
  for (let i = 0; i <= 16; i++) { const z = Z0 + (i / 16) * (Z1 - Z0); ticks += seg(P(...w(i % 2 ? 4.6 : 3.4, z)), P(...w(6.4, z))); }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const col = mk("path", { class: "nf hi" }, g);

  const lv = spring(Z0 + (REST / 8) * (Z1 - Z0), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const z = lv.x;
    if (Math.abs(z - drawn) < 0.01) return;
    drawn = z;
    col.setAttribute("d", poly([P(...w(-4, Z0 - 2)), P(...w(2.6, Z0 - 2)), P(...w(2.6, z)), P(...w(-4, z))]));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], ya = P(0, 0, Z0)[1], yb = P(0, 0, Z1)[1], yTop = P(0, 0, TOP + 10)[1], yBot = P(0, 0, 0)[1];
  let over = null;
  function retarget() {
    const pct = over == null ? REST : over;
    lv.t = Z0 + (pct / 8) * (Z1 - Z0);
    read.textContent = over == null ? "rest" : pct.toFixed(1) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - cx) > 60 || sy < yTop || sy > yBot ? null : clamp(((ya - sy) / (ya - yb)) * 8, 0.2, 8);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { lv.k = 100 * v; lv.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "butyrometer",
  means: "A milk-fat butyrometer: the fat column in the graduated stem rises up the scale toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 58], [200, 150], [200, 100], null],
  mount,
});
