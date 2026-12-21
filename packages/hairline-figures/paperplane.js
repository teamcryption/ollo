/**
 * Paper plane: a sheet of paper on a desk mat, creased down its middle. The
 * pointer along the sheet picks how many folds are made: the nose corners
 * fold in, then in again to a dart, then the halves rise into wings round
 * the keel. At rest the sheet is part folded, its centre crease bright.
 *
 * The pattern: one of many along an axis (picked from the ground plane).
 */
const {
  Cam, clamp, fit, lerp, poly, prism, proj, rings, facing, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 90, W = 64, REST = 1.4, RAD = Math.PI / 180;

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-12, -W / 2 - 10, 0], [L + 12, W / 2 + 10, 0], [L + 12, -W / 2 - 10, 0], [-12, W / 2 + 10, 0], [10, 0, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [mr, mi] = rings(-12, -W / 2 - 10, L + 12, W / 2 + 10, 8, 2);
  put(solid(g), prism(P, front, mr, mi, 0, 3));
  const far = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf" }, g), near = mk("path", { class: "sil" }, g);
  const f = tween(REST);
  let last = NaN;

  // one half of the sheet, as (x, w) points across from the centre line
  function half(v) {
    const a = clamp(v, 0, 1), b = clamp(v - 1, 0, 1), w = lerp(W / 2, W * 0.42, b);
    return [[0, 0], [L, 0], [lerp(lerp(L, L * 0.5, a), L * 0.18, b), w], [0, w]];
  }
  function lift(pts, s, v) {
    const th = clamp(v - 2, 0, 1) * 62 * RAD, z0 = 3.2;
    return pts.map(([x, w]) => P(x, s * w * Math.cos(th), z0 + w * Math.sin(th)));
  }
  function draw(v) {
    if (v === last) return;
    last = v;
    const h = half(v);
    far.setAttribute("d", poly(lift(h, -1, v)));
    near.setAttribute("d", poly(lift(h, 1, v)));
    crease.setAttribute("d", seg(P(0, 0, 3.2), P(L, 0, 3.2)));
  }

  const B = register(stage, (_dt, now) => { draw(tval(f, now)); return !tdone(f, now); });
  bag.add(B.unregister);

  function set(k) {
    tset(f, k == null ? REST : k, performance.now(), 0);
    crease.classList.toggle("hi", k == null);
    near.classList.toggle("hi", k != null);
    read.textContent = k == null ? "rest" : k + (k === 1 ? " fold" : " folds");
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 3);
    if (x < -8 || x > L + 8 || Math.abs(y) > W / 2 + 8) return set(null);
    set(clamp(Math.round((x / L) * 3), 0, 3));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "paperplane",
  means: "A sheet on a desk mat: the pointer along it picks how many folds are made, from flat paper to a winged dart.",
  rules: [1, 5, 6, 8],
  range: [0, 1, 1],
  tour: [[150, 150], [200, 170], [250, 190], null],
  mount,
});
