/**
 * Timber house frame: the skeleton of a house on its deck: stud walls with a
 * door and window openings, and seven roof trusses on the wall plates. The
 * pointer picks a truss by where it is along the house: every truss from the
 * near end to it stands, raised in turn, and those beyond it lie back like
 * dominoes. At rest three are up and the last one raised is bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the wall plates.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rad, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, D = 46, HW = 26, N = 7, STEP = 11, T = 2.2;
const REST = [74, 68, 58, 40, 0, 0, 0], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-4, D + 4, -4], [L + 4, -4, -4], [L + 4, D + 4, -4], [3, D / 2, HW + 27], [-22, D / 2, HW + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const deck = solid(g), [r, i] = rings(-4, -4, L + 4, D + 4, 2.5, 1.4);
  put(deck, prism(P, front, r, i, -4, 0));

  // a timber panel: an outline with its openings left out, as one path; `at` maps its plane to the screen
  const ringOf = (pts, rr) => poly(fillet(pts, pts.map(() => rr), 3));
  const panel = (at, outer, holes) => ringOf(outer.map(at), 1.6) + holes.map((h) => ringOf(h.map(at), 1)).join("");
  const hole = (u0, u1, z0, z1) => [[u0, z0], [u1, z0], [u1, z1], [u0, z1]];
  function wall(map, len, cols, special) {
    const outer = [[0, 0], [0, HW], [len, HW], [len, 0]], holes = [], w = (len - 2.6) / cols;
    for (let c = 0; c < cols; c++) {
      const a = 2.6 + c * w, b = a + w - 2.6, kind = special[c];
      if (kind === "door") holes.push(hole(a, b, 0.8, 18.5), hole(a, b, 21, HW - 2.6));
      else if (kind === "win") holes.push(hole(a, b, 2.4, 8), hole(a, b, 10.4, 18.5), hole(a, b, 21, HW - 2.6));
      else holes.push(hole(a, b, 2.4, HW - 2.6));
    }
    const grp = mk("g", {}, g);
    mk("path", { class: "lo", d: panel(map(0), outer, holes) }, grp);
    mk("path", { class: "sil", d: panel(map(T), outer, holes) }, grp);
  }
  const alongX = (y) => (t) => ([u, z]) => P(u, y + t, z), alongY = (x) => (t) => ([u, z]) => P(x + t, u, z);
  wall(alongX(0), L, 5, {});
  wall(alongY(0), D, 3, {});
  wall(alongY(L - T), D, 3, { 1: "win" });
  wall(alongX(D - T), L, 5, { 1: "win", 2: "door", 4: "win" });

  // a truss: two rafters, a tie and a collar, hinged on the wall plates
  const M = D / 2, RISE = 26, K = (M + 3) / RISE, yl = (h) => -3 + h * K + 4.6;
  const OUTER = [[-3, 0], [M, RISE], [D + 3, 0]], TOPH = (M - 1.6) / K;
  const HOLES = [[[yl(2.8), 2.8], [D - yl(2.8), 2.8], [D - yl(11), 11], [yl(11), 11]], [[yl(13.6), 13.6], [D - yl(13.6), 13.6], [M, TOPH]]];
  const trusses = REST.map((a, k) => {
    const grp = mk("g", {}, g);
    return { x: 3 + k * STEP, back: mk("path", { class: "lo" }, grp), sil: mk("path", { class: "sil" }, grp), a: tween(a), last: NaN };
  });
  function draw(t, deg) {
    if (deg === t.last) return;
    t.last = deg;
    const s = Math.sin(rad(deg)), c = Math.cos(rad(deg));
    const map = (off) => ([y, h]) => P(t.x - h * s + off * c, y, HW + h * c + off * s);
    t.back.setAttribute("d", panel(map(0), OUTER, HOLES));
    t.sil.setAttribute("d", panel(map(T), OUTER, HOLES));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of trusses) { draw(t, tval(t.a, now)); if (!tdone(t.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the plane of the wall plates, nearest truss along the house
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, HW);
    if (x < -22 || x > L + 24 || y < -24 || y > D + 24) return -1;
    return clamp(Math.round((x - 3) / STEP), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = act < 0 ? FAV : act;
    act = a;
    trusses.forEach((t, k) => {
      const lean = a < 0 ? REST[k] : k >= a ? 0 : Math.min(74, 40 + (a - k - 1) * 14);
      tset(t.a, lean, now, Math.abs(k - from) * stag);
      t.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a < N - 1 ? N - a + " rafters" : "1 rafter";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "timberframe",
  means: "The timber skeleton of a house: the roof trusses stand up in turn as far as the pointer, and the rest lie back.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[158, 126], [216, 156], [254, 175], null],
  mount,
});
