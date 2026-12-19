/**
 * Periaktos: a tall three-sided scenery prism on a round turntable, each face
 * painted with its own scene (a door, a window, boarding). The pointer picks a
 * face by where it is across the figure and the prism turns to show it, on
 * the long ease. At rest it stands corner-on, two faces showing, bright. The
 * slider is the prism's height.
 *
 * The pattern: a discrete choice (which face) on the 700ms tween; the hit is
 * a fixed screen band in thirds.
 */
const {
  Cam, circ, fit, facing, open, prism, proj, rad, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RT = 42, CR = 6, B = 1.6, REST = 35;
const wrap = (d) => d - 360 * Math.round(d / 360);
const tri = (r, a) => {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const th = rad(a + k * 120), cx = (RT - 2 * CR) * Math.cos(th), cy = (RT - 2 * CR) * Math.sin(th);
    for (let i = 0; i <= 4; i++) { const p = th + rad(-60 + 30 * i); out.push({ u: cx + r * Math.cos(p), v: cy + r * Math.sin(p), nu: Math.cos(p), nv: Math.sin(p) }); }
  }
  return out;
};
// the scene on each face: rectangles [s0, s1, z0, z1] in face fractions
const SCENES = [[[0.36, 0.64, 0, 0.5]], [[0.28, 0.72, 0.5, 0.78], [0.5, 0.5, 0.5, 0.78]], [[0.14, 0.86, 0.3, 0.3], [0.14, 0.86, 0.5, 0.5], [0.14, 0.86, 0.7, 0.7]]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.94);
  fit(C, [[-46, -46, 0], [46, 46, 0], [46, -46, 0], [-46, 46, 0], [-RT, 0, 112], [RT, 0, 112], [0, RT, 112], [0, -RT, 112]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(46, 72), circ(44.4, 72), 0, 5));
  const body = solid(g);
  body.sil.classList.add("hi");
  const marks = mk("path", { class: "nf lo" }, g);
  const tw = tween(REST);
  let H = 60 + 34 * value, drawn = NaN;

  function draw(a) {
    if (Math.abs(a - drawn) < 0.01) return;
    drawn = a;
    put(body, prism(P, front, tri(CR, a), tri(CR - B, a), 5, 5 + H));
    const d = [];
    SCENES.forEach((sc, k) => {
      const n = rad(a + k * 120 + 60);
      if (!front({ u: 0, v: 0, nu: Math.cos(n), nv: Math.sin(n) })) return;
      const t0 = rad(a + k * 120), t1 = rad(a + (k + 1) * 120);
      const A = [RT * Math.cos(t0), RT * Math.sin(t0)], Bv = [RT * Math.cos(t1), RT * Math.sin(t1)];
      const q = (s, z) => P(A[0] + (Bv[0] - A[0]) * s, A[1] + (Bv[1] - A[1]) * s, 5 + 6 + (H - 12) * z);
      for (const [s0, s1, z0, z1] of sc) {
        d.push(z0 === z1 || s0 === s1 ? open([q(s0, z0), q(s1, z1)]) : open([q(s0, z0), q(s0, z1), q(s1, z1), q(s1, z0)]));
      }
    });
    marks.setAttribute("d", d.join(""));
  }

  const L = register(stage, (dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(L.unregister);

  const cx = P(0, 0, 0)[0], yT = P(0, 0, 118)[1] - 10, yB = P(46, 46, 0)[1] + 16;
  let face = null;
  function retarget() {
    const want = face === null ? REST : -face * 120;
    tset(tw, tw.to + wrap(want - tw.to), performance.now(), 0);
    read.textContent = face === null ? "rest" : face * 120 + "°";
    L.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const u = (p[0] - cx) / 96;
      face = Math.abs(u) <= 1.2 && p[1] > yT && p[1] < yB ? (u < -0.33 ? 0 : u < 0.33 ? 1 : 2) : null;
      retarget();
    },
    leave: () => { face = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { H = 60 + 34 * v; drawn = NaN; draw(tval(tw, performance.now())); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "periaktos",
  means: "A periaktos, a three-sided scenery prism: the pointer picks a face and the prism turns to show it.",
  rules: [1, 2, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[110, 170], [200, 183], [290, 170], null],
  mount,
});
