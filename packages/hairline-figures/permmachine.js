/**
 * Perm machine: a vintage permanent-wave machine, a round foot, a tall pole
 * and a domed crown at the top, with eight heater cords hanging from the
 * crown's rim, a heater clip on the end of each. The pointer picks a cord by
 * its side of the crown: that cord swings far out, and the cords round the
 * crown swing less, staggered from it. At rest the cords hang unevenly, one
 * swung out, its heater bright. The slider is the stagger.
 *
 * The pattern: one of many round a ring; the hit is the pointer's bearing on a
 * fixed plane through the resting heaters.
 */
const { Cam, circ, fit, facing, hull, poly, prism, proj, put, ringAt, seg, solid, tdone, tset, tval, tween, unproj, disposer, mk, pointer, register } = HL;

const N = 8, CR = 15, CZ = 90, L = 46, HZ = CZ - L, FAV = 1;
const REST = [10, 34, 12, 7, 15, 6, 13, 9];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  const far = CR + L * Math.sin((60 * Math.PI) / 180) + 4;
  fit(C, [[-far, 0, 60], [far, 0, 60], [0, -far, 60], [0, far, 60], [0, 0, CZ + 12], [22, 22, 0], [-22, -22, 0], [far * 0.7, far * 0.7, 40]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 22, 36), disc(0, 0, 19.5, 36), 0, 3));
  const back = mk("g", {}, g), mid = mk("g", {}, g), fore = mk("g", {}, g);
  put(solid(mid), prism(P, front, disc(0, 0, 2.6, 16), disc(0, 0, 1.6, 16), 3, CZ));
  const dome = [];
  for (let i = 0; i <= 5; i++) { const t = (i / 5) * (Math.PI / 2); dome.push(...ringAt(P, disc(0, 0, (CR + 2) * Math.cos(t), 32), CZ + 3 + 9 * Math.sin(t))); }
  put(solid(mid), prism(P, front, disc(0, 0, CR + 2, 36), disc(0, 0, CR, 36), CZ, CZ + 3));
  mk("path", { class: "sil", d: poly(hull(dome)) }, mid);

  const cords = [];
  for (let i = 0; i < N; i++) {
    const phi = ((i + 0.5) / N) * Math.PI * 2, cx = Math.cos(phi), cy = Math.sin(phi);
    const grp = mk("g", {}, cx + cy < 0 ? back : fore);
    cords.push({ i, phi, cx, cy, grp, line: mk("path", { class: "nf" }, grp), h: solid(grp), a: tween(REST[i]), last: NaN });
  }
  // paint order: by depth of the rest pose, far cords behind the pole and crown, near ones in front
  [...cords].sort((p, q) => p.cx + p.cy - (q.cx + q.cy)).forEach((c) => (c.cx + c.cy < 0 ? back : fore).appendChild(c.grp));

  function draw(c, deg) {
    if (deg === c.last) return;
    c.last = deg;
    const t = (deg * Math.PI) / 180, r = CR - 1 + L * Math.sin(t), z = CZ - L * Math.cos(t);
    const x = r * c.cx, y = r * c.cy;
    c.line.setAttribute("d", seg(P((CR - 1) * c.cx, (CR - 1) * c.cy, CZ), P(x, y, z)));
    put(c.h, prism(P, front, disc(x, y, 3.4, 16), disc(x, y, 2.4, 16), z - 9, z));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    cords.forEach((c) => { draw(c, tval(c.a, now)); if (!tdone(c.a, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer's bearing round the pole, on the plane of the resting heaters
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, HZ), d = Math.hypot(x, y);
    if (d < 6 || d > far + 10) return -1;
    let b = Math.atan2(y, x);
    if (b < 0) b += Math.PI * 2;
    return Math.floor((b / (Math.PI * 2)) * N) % N;
  }
  const ring = (k, a) => Math.min(Math.abs(k - a), N - Math.abs(k - a));
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cords.forEach((c, k) => {
      tset(c.a, a < 0 ? REST[k] : Math.max(6, 58 - ring(k, a) * 13), now, from < 0 ? 0 : ring(k, from) * stag);
      c.h.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "cord " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "permmachine",
  means: "A vintage perm machine: the heater cord on the pointer's side swings out from the crown, the others less, after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[221, 186], [125, 150], [282, 160], null],
  mount,
});
