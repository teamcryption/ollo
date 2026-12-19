/**
 * Tandoor: a clay drum oven on a square plinth, wide at the foot and drawn in
 * to a round mouth, with two rope bands round its belly. A naan is slapped on
 * the inner wall, seen through the mouth, and three skewers of meat hang over
 * it. The pointer's height over the oven lowers the skewers into the mouth,
 * one after another; the one that went in last is bright. At rest one skewer
 * is half in and the naan is bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous depth (terrain's spring) read from the pointer's
 * screen y against the oven's fixed frame. The drum is drawn as a cover with
 * the mouth cut out, so what is inside shows only through the opening.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 30, RT = 21, RM = 14, H = 44, LEN = 40, UP = 48, DOWN = 8;
const SK = [[-9, 3], [6, -7], [5, 7]], REST = [0.55, 0.2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-36, -36, -5], [36, 36, -5], [36, -36, -5], [-36, 36, -5], [0, 0, UP + LEN + 2]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -36, 36, 36, 8, 1.6);
  put(solid(g), prism(P, front, pr, pi, -5, 0));

  // inside: the naan on the far wall, then the skewers' lower halves
  const naan = [];
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2, a = rad(225) + 0.34 * Math.cos(t); naan.push(P(13.4 * Math.cos(a), 13.4 * Math.sin(a), 35 + 5.5 * Math.sin(t) - 1.2 * Math.cos(2 * t))); }
  const naanEl = mk("path", { class: "nf", d: poly(naan) }, g);
  const lowG = mk("g", {}, g), cover = mk("path", { class: "fo" }, g), shell = mk("g", {}, g), highG = mk("g", {}, g);
  const mk4 = (parent) => [0, 1, 2, 3].map(() => solid(parent));
  const sk = SK.map(([x, y], k) => ({
    k, x, y, z: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN,
    rodLo: mk("path", { class: "nf sil" }, lowG), lo: mk4(lowG), rodHi: mk("path", { class: "nf sil" }, highG), hi: mk4(highG),
  }));

  // the drum: a cover with the mouth cut out (opposite winding), its outline, crease, mouth and bands
  const foot = circ(RB, 64), top = circ(RT, 64), sil = hull(ringAt(P, foot, 0).concat(ringAt(P, top, H)));
  let mouth = ringAt(P, circ(RM, 48), H);
  const area = (q) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  if (Math.sign(area(mouth)) === Math.sign(area(sil))) mouth = mouth.slice().reverse();
  cover.setAttribute("d", poly(sil) + poly(mouth));
  mk("path", { class: "nf sil", d: poly(sil) }, shell);
  const band = (z) => open(ringAt(P, run(circ(RB + (RT - RB) * z / H, 64), front), z));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RT - 1.6, 64), front), H)) + poly(mouth) + band(12) + band(15) }, shell);

  const box = (s, x, y, z) => { const [r, i] = rings(x - 3, y - 3, x + 3, y + 3, 2, 0.8); put(s, prism(P, front, r, i, z, z + 4.5)); };
  const none = (s) => put(s, { sil: "", crease: "" });
  function draw(s) {
    const tip = UP + (DOWN - UP) * clamp(s.z.x, 0, 1);
    if (tip === s.last) return;
    s.last = tip;
    const end = tip + LEN, cut = clamp(H, tip, end);
    s.rodLo.setAttribute("d", cut > tip ? seg(P(s.x, s.y, tip), P(s.x, s.y, cut)) : "");
    s.rodHi.setAttribute("d", seg(P(s.x, s.y, cut), P(s.x, s.y, end)) + seg(P(s.x - 3, s.y, end), P(s.x + 3, s.y, end)));
    for (let j = 0; j < 4; j++) {
      const z = tip + 3 + j * 6.5;
      if (z < H - 0.5) { box(s.lo[j], s.x, s.y, z); none(s.hi[j]); } else { box(s.hi[j], s.x, s.y, z); none(s.lo[j]); }
    }
  }

  const B = register(stage, (dt) => { let m = false; for (const s of sk) { if (stepS(s.z, dt)) m = true; draw(s); } return m; });
  bag.add(B.unregister);

  // the pick: the pointer's screen y over the oven's fixed frame
  const cx = P(0, 0, 0)[0], yTop = P(0, 0, 86)[1], yBot = P(0, 0, 10)[1];
  function set(p) {
    const on = !!p && Math.abs(p[0] - cx) < 115 && p[1] > 10 && p[1] < 310;
    const d = on ? clamp((p[1] - yTop) / (yBot - yTop), 0, 1) : 0;
    let lead = -1;
    sk.forEach((s, k) => { s.z.t = on ? clamp(d * 2 - k * 0.5, 0, 1) : REST[k]; if (on && s.z.t > 0.5) lead = k; });
    if (on && lead < 0) lead = 0;
    sk.forEach((s, k) => [s.rodLo, s.rodHi, ...s.lo.map((e) => e.sil), ...s.hi.map((e) => e.sil)].forEach((e) => e.classList.toggle("hi", k === lead)));
    naanEl.classList.toggle("hi", !on);
    read.textContent = on ? "skw " + sk.filter((s) => s.z.t > 0.5).length : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of sk) { s.z.k = 100 * v; s.z.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "tandoor",
  means: "A clay tandoor with a naan on its inner wall: the pointer lowers three skewers into the mouth, one after another.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[200, 110], [200, 170], [200, 240], null],
  mount,
});
