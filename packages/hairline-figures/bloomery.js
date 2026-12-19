/**
 * Bloomery: a clay shaft furnace, wide at the foot and narrowing to an open
 * mouth, with a tapping arch at its base and a tuyere pipe for the bellows on
 * its flank. Five flames stand in the mouth. The pointer brings the heat: the
 * flame under it climbs highest and its neighbours rise less, staggered out
 * from it. At rest the fire smoulders low, the middle flame bright. The
 * slider is how tall the flames can climb.
 *
 * The pattern: one of many in a single row (toaster), picked by screen x; the
 * flames' targets are read, never their drawn heights.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 24, R1 = 13, TOP = 66, N = 5, FAV = 2;
const REST = [5, 9, 12, 7, 4], TALL = 34;
const E = [Math.SQRT1_2, -Math.SQRT1_2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-R0, -R0, 0], [R0, R0, 0], [R0, -R0, 0], [-R0, R0, 0], [0, 0, TOP + TALL + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rad = (z) => R0 + (R1 - R0) * (z / TOP);
  const onWall = (a, z, out = 0) => P((rad(z) + out) * Math.cos(a), (rad(z) + out) * Math.sin(a), z);

  // the shaft: a tapered solid, its mouth the crease
  const shaft = solid(g);
  put(shaft, { sil: poly(hull(ringAt(P, circ(R0, 48), 0).concat(ringAt(P, circ(R1, 48), TOP)))), crease: poly(ringAt(P, circ(R1 - 2.2, 40), TOP)) });
  // the tapping arch, facing us, and two courses of clay on the near side
  const A0 = Math.PI / 4, arch = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12, a = A0 - 0.38 + 0.76 * t; arch.push(onWall(a, 15 * Math.sin(Math.PI * t) ** 0.6, 0.1)); }
  const courses = [22, 44].map((z) => open(ringAt(P, run(circ(rad(z) + 0.1, 48), front), z))).join("");
  mk("path", { class: "nf lo", d: open(arch) + courses }, shaft.g);
  // the tuyere: a short clay pipe out of the left flank, slanting down into the fire
  const ta = (100 * Math.PI) / 180, tz = 14, tu = [];
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; tu.push([Math.cos(t), Math.sin(t)]); }
  const tring = (out, z) => tu.map(([c, s]) => P((rad(z) + out) * Math.cos(ta) - 3.2 * c * Math.sin(ta), (rad(z) + out) * Math.sin(ta) + 3.2 * c * Math.cos(ta), z + 3.2 * s));
  mk("path", { class: "sil", d: poly(hull(tring(-1, tz).concat(tring(13, tz + 5)))) }, g);
  mk("path", { class: "nf lo", d: poly(tring(13, tz + 5)) }, g);

  // the flames: tongues in the plane that faces us, far to near is left to right here
  const flames = [];
  for (let k = 0; k < N; k++) flames.push({ k, s: (k - 2) * 4.6, el: mk("path", { class: "sil" }, g), sp: spring(REST[k]), last: NaN });
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R1 - 2.2, 40), front), TOP)) }, g);

  function tongue(f, h) {
    const w = 3.4, lean = (f.k - 2) * 0.9;
    const pts = [[-w, 0], [w, 0], [w * 0.9, h * 0.45], [lean + w * 0.25, h * 0.85], [lean, h], [lean - w * 0.55, h * 0.7], [-w * 0.95, h * 0.4]];
    return fillet(pts, [0, 0, w, w * 0.6, 0.4, w * 0.6, w], 4).map(([s, z]) => P(f.s * E[0] + s * E[0], f.s * E[1] + s * E[1], TOP - 1 + z));
  }
  function draw(f) {
    const h = f.sp.x;
    if (Math.abs(h - f.last) < 0.01) return;
    f.last = h;
    f.el.setAttribute("d", poly(tongue(f, h)));
  }

  const B = register(stage, (dt) => { let m = false; for (const f of flames) { if (stepS(f.sp, dt)) m = true; draw(f); } return m; });
  bag.add(B.unregister);

  const sx0 = P(0, 0, TOP)[0], sxk = (k) => P(flames[k].s * E[0], flames[k].s * E[1], TOP)[0];
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    flames.forEach((f, k) => {
      f.sp.t = a < 0 ? REST[k] : clamp(6 + TALL * reach * Math.max(0.2, 1 - 0.32 * Math.abs(k - a)), 4, TALL + 6);
      f.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(900 + 500 * reach - 60 * Math.abs(a - 2)) + "°C";
    B.wake();
  }
  function hit([sx, sy]) {
    if (Math.abs(sx - sx0) > 90 || sy < 20 || sy > 300) return -1;
    let best = 0, bd = Infinity;
    for (let k = 0; k < N; k++) { const d = Math.abs(sx - sxk(k)); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (act >= 0) { const a = act; act = -2; setActive(a); } }, destroy: bag.dispose };
}

hairline({
  name: "bloomery",
  means: "A clay shaft furnace: the flame under the pointer climbs highest out of the mouth, its neighbours rising less after it.",
  rules: [1, 2, 3, 5],
  range: [0.3, 1, 1],
  tour: [[185, 90], [200, 77], [222, 90], null],
  mount,
});
