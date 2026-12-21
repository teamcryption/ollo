/**
 * Food stall row: three festival stall fronts side by side on one pavement,
 * each a tall back board, a serving counter with its own cookware and a
 * striped awning with a scalloped edge, and a short queue of people in
 * front. The pointer picks a stall by where it is along the row: its awning
 * swings up open, the awnings beside it rise a little, staggered from it.
 * At rest one awning is open, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on a fixed plane
 * through the counter tops, nearest stall along x.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, SW = 38, GAP = 5, X0 = 2, CZ = 16, BZ = 42, EXT = 24;
const X1 = X0 + N * SW + (N - 1) * GAP, Y1 = 58;
const REST = [31, 40, 33], FAV = 1, OPEN = 47, Q = [2, 3, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[X0 - 4, -2, -3], [X1 + 4, Y1, -3], [X1 + 4, -2, BZ + 6], [X0 - 4, Y1, -3], [X0, 0, BZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  box(g, X0 - 4, -2, X1 + 4, Y1, -3, 0, 3, 1.2);
  mk("path", { class: "nf dash", d: seg(P(X0, 40, 0), P(X1, 40, 0)) }, g);

  const stalls = [];
  for (let k = 0; k < N; k++) {
    const x0 = X0 + k * (SW + GAP), x1 = x0 + SW, xc = (x0 + x1) / 2;
    box(g, x0, 0, x1, 3, 0, BZ);
    box(g, x0 + 1, 12, x1 - 1, 21, 0, CZ, 1.5, 0.7);
    // cookware that names each stall: pots, a griddle with a hood, a tall urn
    if (k === 0) { box(g, x0 + 6, 13, x0 + 13, 20, CZ, CZ + 6, 3.5, 0.6); box(g, x0 + 17, 13, x0 + 24, 20, CZ, CZ + 4, 3.5, 0.6); }
    if (k === 1) { box(g, x0 + 5, 12.5, x1 - 5, 20, CZ, CZ + 2, 1, 0.5); box(g, x0 + 8, 13, x1 - 8, 16, CZ + 2, CZ + 9, 1.2, 0.5); }
    if (k === 2) { box(g, xc - 4, 13, xc + 4, 20, CZ, CZ + 11, 4, 0.7); box(g, xc + 7, 14, xc + 12, 19, CZ, CZ + 3, 2.5, 0.5); }
    const aw = mk("g", {}, g);
    stalls.push({ k, x0, x1, sil: mk("path", { class: "sil" }, aw), cr: mk("path", { class: "nf lo" }, aw), val: mk("path", {}, aw), z: tween(REST[k]), last: NaN });
    // the queue: people standing on the line
    for (let q = 0; q < Q[k]; q++) {
      const px = xc - 6 + q * 5, py = 32 + q * 7;
      box(g, px - 2.6, py - 2.6, px + 2.6, py + 2.6, 0, 10, 2.6, 0.6);
      box(g, px - 2, py - 2, px + 2, py + 2, 11, 15, 2, 0.5);
    }
  }

  function draw(s, zf) {
    if (zf === s.last) return;
    s.last = zf;
    const yf = 3 + EXT, c = (x, y, z) => P(x, y, z);
    const pts = [c(s.x0, 3, BZ), c(s.x1, 3, BZ), c(s.x0, yf, zf), c(s.x1, yf, zf), c(s.x0, 3, BZ - 1.5), c(s.x1, 3, BZ - 1.5), c(s.x0, yf, zf - 1.5), c(s.x1, yf, zf - 1.5)];
    s.sil.setAttribute("d", poly(hull(pts)));
    let st = "";
    for (let i = 1; i < 6; i++) { const x = s.x0 + (i * SW) / 6; st += seg(c(x, 3.5, BZ), c(x, yf - 0.5, zf)); }
    s.cr.setAttribute("d", st);
    const v = [c(s.x0, yf, zf - 1.5)];
    for (let i = 0; i <= 18; i++) v.push(c(s.x0 + (i * SW) / 18, yf, zf - 1.5 - 4 * Math.abs(Math.sin((i * Math.PI) / 3))));
    v.push(c(s.x1, yf, zf - 1.5));
    s.val.setAttribute("d", poly(v));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    stalls.forEach((s) => { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CZ);
    if (x < X0 - 4 || x > X1 + 4 || y < -2 || y > Y1) return -1;
    return clamp(Math.floor((x - X0 + GAP / 2) / (SW + GAP)), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    stalls.forEach((s, k) => {
      const z = a < 0 ? REST[k] : k === a ? OPEN : clamp(36 - 4 * Math.abs(k - a), 30, 36);
      tset(s.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "stall " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "festivalfood",
  means: "Three festival food stalls: the awning of the stall under the pointer swings up open, the ones beside it rise a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 140], [215, 166], [262, 190], null],
  mount,
});
