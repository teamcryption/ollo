/**
 * Shekere: a round bottle gourd with a short open neck, wrapped in a knotted
 * net strung with beads, the net gathered in a cord ring under the neck and
 * hanging in a short bead fringe at the foot. The pointer beside the gourd
 * swings the net round it, toward the pointer's side, on a spring; the beads
 * on the far side pass out of sight. At rest the net is turned a little and
 * the knot bead at the front is bright. The slider is the swing's reach.
 *
 * The pattern: a continuous turn on a spring; the hit is the rest box.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, proj, rad, ringAt, run, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const PROF = [[10, 1], [22, 6], [30, 16], [33, 28], [31, 40], [24, 50], [14, 56], [9, 62], [7, 72]];
const ROWS = [12, 20, 28, 36, 44], NB = 14, REST = 12, MAX = 60, AZ = Math.PI / 4;
const rAt = (z) => { for (let i = 1; i < PROF.length; i++) if (z <= PROF[i][1]) { const [r0, z0] = PROF[i - 1], [r1, z1] = PROF[i]; return r0 + ((r1 - r0) * (z - z0)) / (z1 - z0); } return 7; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 2.9);
  const box = PROF.map(([r, z]) => [[-r, 0, z], [r, 0, z], [0, -r, z], [0, r, z]]).flat();
  fit(C, box.concat([[0, 0, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const body = solid(g), pts = [];
  for (const [r, z] of PROF.slice(0, 7)) pts.push(...ringAt(P, circ(r, 40), z));
  body.sil.setAttribute("d", poly(hull(pts)));
  const neck = solid(g), np = [];
  for (const [r, z] of [[9.5, 52], [8, 62], [7, 72]]) np.push(...ringAt(P, circ(r, 32), z));
  neck.sil.setAttribute("d", poly(hull(np)));
  neck.cr.setAttribute("d", poly(ringAt(P, circ(5.6, 32), 72)));
  const cord = (r, z) => open(ringAt(P, run(circ(r, 40), front), z));
  mk("path", { class: "nf", d: cord(rAt(51) + 1.2, 51) + cord(rAt(53) + 1.2, 53) }, g);
  const net = mk("path", { class: "nf lo" }, g);
  const beads = [];
  ROWS.forEach((z, j) => { for (let k = 0; k < NB; k++) beads.push({ j, k, z, el: mk("ellipse", { rx: 1.7, ry: 1.4, class: "dot off" }, g) }); });
  const knot = beads.find((b) => b.j === 2 && b.k === 0);
  const sp = spring(REST);
  let last = NaN;
  const pos = (j, k, phi) => { const z = ROWS[j], a = ((k + (j % 2) * 0.5) / NB) * Math.PI * 2 + rad(phi), r = rAt(z) + 1.2; return { a, p: P(r * Math.cos(a), r * Math.sin(a), z), vis: Math.cos(a - AZ) > 0.12 }; };
  function draw() {
    const phi = clamp(sp.x, -MAX * 1.3, MAX * 1.3);
    if (Math.abs(phi - last) < 0.01) return;
    last = phi;
    let d = "";
    const at = ROWS.map((_, j) => Array.from({ length: NB }, (_, k) => pos(j, k, phi)));
    for (let j = 0; j < ROWS.length - 1; j++) for (let k = 0; k < NB; k++) {
      const a = at[j][k], b = at[j + 1][k], c = at[j + 1][(k + (j % 2 ? 1 : NB - 1)) % NB];
      if (a.vis && b.vis) d += "M" + a.p.join(",") + "L" + b.p.join(",");
      if (a.vis && c.vis) d += "M" + a.p.join(",") + "L" + c.p.join(",");
    }
    for (let k = 0; k < NB; k++) {
      const a = at[ROWS.length - 1][(k + NB - 1) % NB], b = at[ROWS.length - 1][k];
      const top = P((rAt(51) + 1.2) * Math.cos(a.a), (rAt(51) + 1.2) * Math.sin(a.a), 51);
      if (a.vis) d += "M" + a.p.join(",") + "L" + top.join(",");
      const lo = at[0][k];
      if (lo.vis) { const f = P((rAt(6) + 1) * Math.cos(lo.a), (rAt(6) + 1) * Math.sin(lo.a), 4); d += "M" + lo.p.join(",") + "L" + f.join(","); }
    }
    net.setAttribute("d", d);
    for (const b of beads) { const q = at[b.j][b.k]; b.el.setAttribute("cx", q.p[0]); b.el.setAttribute("cy", q.p[1]); b.el.setAttribute("display", q.vis ? "inline" : "none"); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 30)[0], top = P(0, 0, 76)[1], bot = P(0, 0, 0)[1];
  function retarget() {
    sp.t = over === null ? REST : clamp((over - cx) / 80, -1, 1) * MAX * reach;
    for (const b of beads) b.el.setAttribute("class", b === knot ? "dot" : b.j === 2 ? "dot m" : "dot off");
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = Math.abs(p[0] - cx) < 120 && p[1] > top - 10 && p[1] < bot + 10 ? p[0] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shekere",
  means: "A shekere gourd in its beaded net: the net swings round the gourd toward the pointer's side, its far beads passing out of sight.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[260, 160], [140, 170], [230, 120], null],
  mount,
});
