/**
 * Shishi-odoshi: a bamboo deer scarer on a gravel bed. A tube pivots between
 * two posts; its back end rests on a strike stone, its open mouth waits under
 * a thin spout, and a stone basin sits past the mouth. The pointer is the
 * water: moving along the tube toward the spout fills it, and the tube tips
 * its mouth down toward the basin. At rest the mouth is up and the back end
 * lies on the stone, the tube bright. The slider is how far the tube tips.
 *
 * The pattern: a continuous aim on one spring; the hit is on the tube's
 * vertical plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, rings, run, clamp, lerp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -4, PZ = 32, LB = 42, LF = 48, TR = 4.2, REST = 21;
const V = [0.612, 0.612, 0.5];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a ring of radius r round an axis in the x-z plane at angle a, centred on c
function ring3(c, a, r, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, n3 = [-Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)];
    out.push({ p: [c[0] + r * n3[0], c[1] + r * n3[1], c[2] + r * n3[2]], n: n3 });
  }
  return out;
}
const along = (a, d, y = 0) => [PX + d * Math.cos(a), y, PZ + d * Math.sin(a)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tip = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-66, -26, 0], [90, 24, 0], [90, -26, 0], [-66, 24, 0], [84, 0, 62], [41, 0, 55], [-4, 0, 38]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-66, -26, 90, 24, 12, 2.2);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  const [sr, si] = rings(-56, -9, -40, 9, 6, 1.5);
  put(solid(g), prism(P, front, sr, si, 3, 13));
  put(solid(g), prism(P, front, disc(PX, -7, 2.4, 16), null, 3, PZ + 3));
  const tube = solid(g);
  put(solid(g), prism(P, front, disc(PX, 7, 2.4, 16), null, 3, PZ + 3));
  put(solid(g), prism(P, front, disc(60, 0, 13, 40), disc(60, 0, 10.5, 40), 3, 17));
  put(solid(g), prism(P, front, disc(84, 0, 2.4, 16), null, 3, 60));
  const sp = [...ring3([46, 0, 57], 0, 2.2), ...ring3([86, 0, 57], 0, 2.2)].map((s) => P(...s.p));
  mk("path", { class: "sil", d: poly(hull(sp)) }, g);
  tube.sil.classList.add("hi");

  const s = spring(REST);
  let drawn = NaN;
  function draw(phi) {
    if (Math.abs(phi - drawn) < 1e-3) return;
    drawn = phi;
    const a = rad(phi), r0 = ring3(along(a, -LB), a, TR), r1 = ring3(along(a, LF), a, TR);
    const pts = r0.concat(r1).map((q) => P(...q.p));
    const node = run(ring3(along(a, LF * 0.42), a, TR), (q) => q.n[0] * V[0] + q.n[1] * V[1] + q.n[2] * V[2] > 0);
    put(tube, { sil: poly(hull(pts)), crease: poly(r1.map((q) => P(...q.p))) + open(node.map((q) => P(...q.p))) });
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  const o = P(0, 0, 0), ex = P(1, 0, 0), ez = P(0, 0, 1);
  const e1 = [ex[0] - o[0], ex[1] - o[1]], e2 = [ez[0] - o[0], ez[1] - o[1]], det = e1[0] * e2[1] - e1[1] * e2[0];
  let fill = -1;
  function aim(f) {
    fill = f;
    s.t = f < 0 ? REST : lerp(REST, -tip, f);
    read.textContent = f < 0 ? "rest" : Math.round(f * 240) + "ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - o[0], dy = sy - o[1], x = (dx * e2[1] - dy * e2[0]) / det, z = (e1[0] * dy - e1[1] * dx) / det;
      aim(x < -70 || x > 94 || z < -8 || z > 68 ? -1 : clamp((x + 40) / 85, 0, 1));
    },
    leave: () => aim(-1),
  }));
  aim(-1);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tip = v; if (fill >= 0) aim(fill); }, destroy: bag.dispose };
}

hairline({
  name: "shishiodoshi",
  means: "A bamboo deer scarer: the pointer fills the tube along its length, and it tips its mouth down toward the basin.",
  rules: [1, 3, 5, 8],
  range: [8, 20, 24],
  tour: [[130, 110], [225, 104], [290, 120], null],
  mount,
});
