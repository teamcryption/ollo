/**
 * Customer review: a five-step podium on one base, each step taller than the
 * last, and on each a star token on a stem, standing up to face the street.
 * The pointer gives the rating: the stars up to the step under it rise on
 * their stems, staggered out from it, and the stars past it sink back. At
 * rest the review stands at four, the fourth star bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a stepped row; the hit tests each step on its
 * own rest top (rule 01, stepped parts).
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, unproj, tset, tval, tween, tdone, circ,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, W = 15, Y0 = -12, Y1 = 12, BASE = 3, R = 5.2, RI = 2.2, TH = 1.5;
const H = [7, 12, 17, 22, 27], REST = [6, 8, 10, 12, 1], FAV = 3, HI = 15;
const cxOf = (i) => i * W + W / 2;
const D = [1 / Math.SQRT2, -1 / Math.SQRT2], BK = [-1 / Math.SQRT2, -1 / Math.SQRT2];
const STAR = (() => {
  const pts = [];
  for (let j = 0; j < 10; j++) { const a = Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? RI : R; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return fillet(pts, pts.map((_, j) => (j % 2 ? 0.5 : 0.8)), 3);
})();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.25);
  const X1 = N * W;
  fit(C, [[-4, Y0 - 4, 0], [X1 + 4, Y1 + 4, 0], [-4, Y1 + 4, 0], [X1 + 4, Y0 - 4, 0], [cxOf(0), 0, H[0] + HI + 2 * R + 4], [cxOf(4), 0, H[4] + HI + 2 * R + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-4, Y0 - 4, X1 + 4, Y1 + 4, 4, 1.4);
  put(solid(g), prism(P, front, bo, bi, 0, BASE));

  const stars = [];
  for (let i = 0; i < N; i++) {
    const [o, n] = rings(i * W + 0.6, Y0, (i + 1) * W - 0.6, Y1, 2.2, 1);
    put(solid(g), prism(P, front, o, n, BASE, BASE + H[i]));
    const grp = mk("g", {}, g);
    stars.push({ i, stem: solid(grp), back: mk("path", { class: "lo" }, grp), face: mk("path", { class: "sil" }, grp), z: tween(REST[i]), last: NaN });
  }

  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    const cx = cxOf(s.i), top = BASE + H[s.i], cz = top + 1 + lift + R;
    const stemR = circ(0.9, 12).map((q) => ({ ...q, u: q.u + cx, v: q.v }));
    put(s.stem, prism(P, front, stemR, null, top, cz - 1));
    const face = (off) => STAR.map(([a, b]) => P(cx + a * D[0] + off * BK[0], a * D[1] + off * BK[1], cz + b));
    s.back.setAttribute("d", poly(face(TH)));
    s.face.setAttribute("d", poly(face(0)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    stars.forEach((s) => { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  // the hit: each step tested on its own rest top; the one whose middle is nearest
  function hit([sx, sy]) {
    let best = -1, bd = 20;
    for (let i = 0; i < N; i++) {
      const [x, y] = unproj(C, sx, sy, BASE + H[i] + 8);
      const d = Math.hypot(clamp(x - cxOf(i), -W, W) * 1.2, y);
      if (d < bd && Math.abs(x - cxOf(i)) < W) { bd = d; best = i; }
    }
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    stars.forEach((s, i) => {
      const z = a < 0 ? REST[i] : i <= a ? HI - (a - i) * 1.5 : 0.5;
      tset(s.z, z, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      const on = i === (a < 0 ? FAV : a);
      s.face.classList.toggle("hi", on);
      s.face.classList.toggle("sil", !on);
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " stars" : " star");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "customerreview",
  means: "A five-step podium of star tokens: the stars up to the step under the pointer rise on their stems, and the rest sink.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[131, 143], [269, 147], [234, 144], null],
  mount,
});
