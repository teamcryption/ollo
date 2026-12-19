/**
 * Cyber security: a server cabinet on a slab, and in front of it a shield of
 * four plates on a rail, a padlock on the foremost. The pointer splits the
 * shield: its plates slide apart along the rail, staggered from the one
 * pointed at, which goes bright. At rest the plates stand close together and
 * the padlock is bright. The slider is how far apart they go.
 *
 * The pattern: one of many in a single row (riffle); the hit is on fixed
 * bands of the screen, the split pose's right edges.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, Y0 = 4, CLOSE = 3.6, GAP = 11.5, T = 2.4;
const SCALE = [1, 0.97, 0.94, 0.91];
const SHIELD = fillet([[0, 55], [22, 49], [22, 25], [14, 10], [0, 1], [-14, 10], [-22, 25], [-22, 49]], [3, 3, 12, 10, 2, 10, 12, 3], 6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-32, -38, -5], [32, -38, -5], [32, 48, -5], [-32, 48, -5], [-26, -32, 66], [26, -32, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts, y) => pts.map(([x, z]) => P(x, y, z));

  block(-32, -38, 32, 48, 7, 1.6, -5, 0);
  // the cabinet: six units on the side we see, each with a handle and a lamp
  block(-26, -32, 26, -3, 3, 1.4, 0, 66);
  let units = "", lamps = "";
  const on = (y, z) => P(26, y, z);
  for (let k = 0; k < 6; k++) {
    const z = 5 + k * 9.6;
    units += poly(fillet([on(-28.5, z), on(-6.5, z), on(-6.5, z + 7.4), on(-28.5, z + 7.4)], [2, 2, 2, 2], 3));
    units += seg(on(-25, z + 3.7), on(-18, z + 3.7));
    lamps += poly(circ(1.1, 14).map((q) => on(-10 + q.u, z + 3.7 + q.v)));
  }
  mk("path", { class: "nf lo", d: units }, g);
  mk("path", { class: "dot m", d: lamps }, g);
  block(-4, 1, 4, 45, 2, 0.8, 0, 2);

  const plates = SCALE.map((s, k) => {
    const grp = mk("g", {}, g), pts = SHIELD.map(([x, z]) => [x * s, 1 + z * s]);
    const sil = mk("path", { class: "sil", d: poly(hull(face(pts, 0).concat(face(pts, T)))) }, grp);
    mk("path", { class: "nf lo", d: poly(face(pts.map(([x, z]) => [x * 0.9, 29 + (z - 29) * 0.91]), T)) }, grp);
    return { k, grp, sil, y: tween(Y0 + k * CLOSE), last: NaN };
  });
  // the padlock on the foremost plate: a shackle behind a body with a keyhole
  const lock = mk("g", {}, plates[N - 1].grp);
  const arch = (r, rev) => { const a = []; for (let i = 0; i <= 16; i++) { const t = (Math.PI * i) / 16; a.push([r * Math.cos(t), 36 + r * Math.sin(t)]); } return rev ? a.reverse() : a; };
  const shackle = [[7, 30], ...arch(7), [-7, 30], [-4, 30], ...arch(4, true), [4, 30]];
  const body = fillet([[-10.5, 17], [10.5, 17], [10.5, 33], [-10.5, 33]], [2.5, 2.5, 2.5, 2.5], 5);
  const bow = mk("path", { class: "", d: poly(face(shackle, T + 2.5)) }, lock);
  const bodySil = mk("path", { class: "", d: poly(hull(face(body, T).concat(face(body, T + 4.5)))) }, lock);
  mk("path", { class: "nf lo", d: open(face([[10.5, 19], [10.5, 31.5], [9.5, 33], [-9, 33]], T + 4.5)) }, lock);
  mk("path", { class: "dot m", d: poly(face(circ(1.9, 18).map((q) => [q.u, 26.4 + q.v]), T + 4.5)) }, lock);
  mk("path", { class: "nf", d: seg(P(0, T + 4.5, 26), P(0, T + 4.5, 21.5)) }, lock);

  const O = P(0, 0, 0);
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of plates) {
      const y = tval(p.y, now);
      if (y !== p.last) { p.last = y; const q = P(0, y, 0); p.grp.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); }
      if (!tdone(p.y, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  // the split pose's right edges, fixed; left of a plate's edge and right of the next one's is that plate
  const edges = SCALE.map((s, k) => P(22 * s, Y0 + k * GAP + T, 30)[0]);
  function hit([sx, sy]) {
    if (sx < 50 || sx > P(32, -38, 0)[0] + 6 || sy < 12 || sy > 312) return -1;
    for (let k = N - 1; k > 0; k--) if (sx <= edges[k]) return k;
    return 0;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    spread(now, from);
    plates.forEach((p, k) => p.sil.classList.toggle("hi", k === a));
    bow.classList.toggle("hi", a < 0);
    bodySil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "layer " + (a + 1);
    B.wake();
  }
  function spread(now, from) {
    const step = act < 0 ? CLOSE : CLOSE + (GAP - CLOSE) * reach;
    plates.forEach((p, k) => tset(p.y, Y0 + k * step, now, Math.abs(k - from) * 45));
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; spread(performance.now(), Math.max(act, 0)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "cybershield",
  means: "A shield of four plates guards a server: they slide apart on their rail, and the one pointed at is bright.",
  rules: [1, 2, 5, 6],
  range: [0.5, 1, 1.1],
  tour: [[142, 191], [204, 170], [240, 150], null],
  mount,
});
