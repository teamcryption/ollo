/**
 * Secchi disk: a flat round disk, two opposite quarters hatched dark, a small
 * weight under it, hanging from a reel block on a rope marked with dots at
 * even lengths. The pointer's height sets how deep the disk sinks; the rope
 * pays out with it, its marks sliding down. At rest the disk hangs part way
 * down, bright. The slider is the spacing of the rope's marks.
 *
 * The pattern: a part riding a line to the pointer (a spring).
 */
const {
  Cam, circ, clamp, facing, fit, flatDot, hull, poly, prism, proj, place, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 24, TOPZ = 120, ZMAX = 76, REST = 44, NM = 20;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-R, -R, -10], [R, R, -10], [R, -R, 0], [-R, R, 0], [0, 0, TOPZ + 10], [-R, -R, ZMAX]], 200, 178);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const weight = solid(g), disk = solid(g), face = mk("path", { class: "nf lo" }, g);
  disk.sil.classList.add("hi");
  const rope = mk("path", { class: "nf lo" }, g);
  const marks = [];
  for (let i = 0; i < NM; i++) marks.push(flatDot(g, C, 1.6, "dot off"));
  // the reel block the rope pays out of, painted last so spare marks hide in it
  put(solid(g), prism(P, front, disc(0, 0, 7, 24), disc(0, 0, 5, 24), TOPZ, TOPZ + 10));

  const zd = spring(REST, { eps: 0.05 });
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    put(weight, prism(P, front, disc(0, 0, 3.5, 16), disc(0, 0, 2, 16), z - 9, z));
    put(disk, prism(P, front, disc(0, 0, R), disc(0, 0, R - 2), z, z + 1.6));
    const t = z + 1.6, at = (u, v) => P(u, v, t);
    let d = seg(at(-R + 2, 0), at(R - 2, 0)) + seg(at(0, -R + 2), at(0, R - 2));
    for (const c of [7, 13, 19]) d += seg(at(c, 0), at(0, c)) + seg(at(-c, 0), at(0, -c));
    face.setAttribute("d", d);
    rope.setAttribute("d", seg(P(0, 0, t), P(0, 0, TOPZ)));
    marks.forEach((m, i) => place(m, P(0, 0, Math.min(t + (i + 1) * gap, TOPZ + 4))));
  }
  const B = register(stage, (dt) => { const m = stepS(zd, dt); draw(zd.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height on the rope's line, read from fixed screen points
  const o = P(0, 0, 0), k = o[1] - P(0, 0, 1)[1];
  let tz = -1;
  function aim(z) {
    tz = z;
    zd.t = z < 0 ? REST : z;
    read.textContent = z < 0 ? "rest" : ((ZMAX + 8 - zd.t) / 12).toFixed(1) + " m";
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - o[0]) > 90) return aim(-1);
    aim(clamp((o[1] - sy) / k, 0, ZMAX));
  }
  aim(-1);
  bag.add(pointer(stage, { move, leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "secchi",
  means: "A Secchi disk on its marked rope: it sinks to the pointer's height, the rope paying out mark by mark.",
  rules: [1, 3, 5, 6],
  range: [6, 9, 14],
  tour: [[200, 110], [200, 210], [200, 268], null],
  mount,
});
