/**
 * Dance studio: a two-wall studio with a wall of mirror behind a ballet barre,
 * a grand piano with its lid up, a tall speaker, and a pleated curtain over
 * three tall windows. The curtain's edge follows the pointer along its rail,
 * and the daylight it lets in lies in strips across the floor. At rest it
 * stands half drawn, bright. The slider is how far it may draw back.
 *
 * The pattern: one part on a rail, answering where the pointer is; the hit is
 * on the rail's own fixed line.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 76, S = 1.8, RAIL = -53, END = 54, REST = -16, LO = -50, PLEATS = 8;
const WINS = [[-48, -20], [-14, 14], [20, 48]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null, last = NaN;
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3)), s = solid(g);
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const drum = (x, y, R, z0, z1) => {
    const at = (k) => circ(k, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(solid(g), prism(P, front, at(R), R > 3 ? at(R - 1) : null, z0, z1));
  };
  const onX = (x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 8).map((q) => P(x, q.u, q.v))) }, g);
  const onY = (y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, g);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, g);
  const bar = (a, b, r) => poly(hull([a, b].flatMap((p) => { const [u, v] = P(...p); return circ(r * S, 14).map((q) => [u + q.u, v + q.v]); })));

  box(-W - 4, -W - 4, W, W, -5, 0, 2);
  box(-W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(-W, -W - 4, W, -W, 0, H, 0.8);
  // the mirror: four tall panes, a glint on two of them
  onX(-W, -52, 5, 52, 68, 1.5);
  for (const y of [-26, 0, 26]) line([[-W, y, 5], [-W, y, 68]]);
  for (const [y, z] of [[-46, 44], [-41, 44], [32, 46], [37, 46]]) line([[-W, y, z + 16], [-W, y + 10, z]]);
  // the windows: tall, three panes high
  for (const [a, b] of WINS) {
    onY(-W, a, 12, b, 66, 1.5);
    mk("path", { class: "nf lo", d: [30, 48].map((z) => seg(P(a, -W, z), P(b, -W, z))).join("") + seg(P((a + b) / 2, -W, 12), P((a + b) / 2, -W, 66)) }, g);
  }
  const sun = WINS.map(() => mk("path", { class: "nf" }, g)), sash = mk("path", { class: "nf lo" }, g);
  mk("path", { d: bar([LO - 4, RAIL, 71], [END + 2, RAIL, 71], 1.1) }, g);
  const cloth = mk("path", { class: "sil hi" }, g), pleats = mk("path", { class: "nf lo" }, g);
  // the barre on its brackets, two rails high
  for (const y of [-40, -6, 28]) mk("path", { d: bar([-W, y, 25], [-49, y, 25], 1) + bar([-49, y, 0], [-49, y, 34], 1) }, g);
  for (const z of [24, 34]) mk("path", { class: "sil", d: bar([-49, -48, z], [-49, 34, z], 1.3) }, g);
  // the speaker
  box(-52, 38, -36, 54, 0, 4, 2);
  box(-51, 39, -37, 53, 4, 42, 2);
  onX(-37, 41, 8, 51, 20, 6); onX(-37, 43.5, 11, 48.5, 17, 3, "nf lo"); onX(-37, 42.5, 25, 49.5, 33, 4);
  // the grand piano: legs, case, strings, raised lid, keys
  const plan = fillet([[0, 4], [44, 4], [44, 42], [30, 42], [20, 37], [12, 22], [0, 20]], [4, 1.5, 1.5, 8, 10, 10, 6], 6);
  for (const [x, y] of [[5, 12], [38, 9], [38, 36]]) drum(x, y, 1.7, 0, 16);
  const flat = (z) => plan.map(([x, y]) => P(x, y, z));
  mk("path", { class: "sil", d: poly(hull(flat(15).concat(flat(25)))) }, g);
  mk("path", { class: "nf", d: poly(flat(25)) }, g);
  mk("path", { class: "nf lo", d: [8, 12, 16, 20].map((y) => seg(P(5, y, 25), P(30, y + (y - 8) * 0.7, 25))).join("") }, g);
  line([[22, 34, 25], [22, 22, 46]], "nf");
  mk("path", { class: "sil", d: poly(plan.map(([x, y]) => P(x, 4 + (y - 4) * 0.56, 25 + (y - 4) * 0.83))) }, g);
  box(36, 5, 50, 41, 16, 21, 1);
  mk("path", { class: "nf lo", d: Array.from({ length: 8 }, (_, i) => seg(P(44, 8.5 + i * 4, 21), P(49.5, 8.5 + i * 4, 21))).join("") }, g);

  const lead = spring(REST);
  function draw() {
    const e = lead.x;
    if (Math.abs(e - last) < 0.02) return;
    last = e;
    const w = END - e, hem = (t, z) => P(e + w * t, RAIL + Math.min(2, w / 24) * Math.sin(2 * Math.PI * PLEATS * t), z), n = PLEATS * 8;
    const foot = Array.from({ length: n + 1 }, (_, i) => hem(i / n, 5));
    cloth.setAttribute("d", poly([P(e, RAIL, 70), ...foot, P(END, RAIL, 70)]));
    pleats.setAttribute("d", Array.from({ length: PLEATS - 1 }, (_, i) => seg(P(e + w * (i + 1) / PLEATS, RAIL, 69), hem((i + 1.2) / PLEATS, 6))).join(""));
    let cross = "";
    WINS.forEach(([a, b], i) => {
      const c = Math.min(b, e), far = -40, near = 40, k = 12;
      if (c - a < 1.5) { sun[i].setAttribute("d", ""); return; }
      const q = (x, y) => [x - (y - far) / (near - far) * k, y];
      sun[i].setAttribute("d", poly(fillet([q(a, far), q(c, far), q(c, near), q(a, near)].map(([x, y]) => P(x, y, 0)), [2, 2, 2, 2])));
      for (const y of [-13, 14]) cross += seg(P(...q(a, y), 0), P(...q(c, y), 0));
    });
    sash.setAttribute("d", cross);
  }
  const B = register(stage, (dt) => { const m = stepS(lead, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    lead.t = over === null ? REST : clamp(over, LO, reach);
    read.textContent = over === null ? "rest" : Math.round((lead.t - LO) / (42 - LO) * 100) + "%";
    B.wake();
  }
  const x0 = P(0, RAIL, 0)[0], dx = P(1, RAIL, 0)[0] - x0;
  bag.add(pointer(stage, {
    move: (p) => { over = (p[0] - x0) / dx; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dancestudio",
  means: "A dance studio: the curtain draws back along its rail to the pointer and daylight falls in strips across the floor.",
  rules: [1, 3, 5, 8],
  range: [16, 40, 42],
  tour: [[350, 130], [220, 100], [290, 130], null],
  mount,
});
