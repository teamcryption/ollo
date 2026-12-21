/**
 * Wreath frame: a flat wire ring of two hoops lying on the bench, clamped
 * into eight sections, with bunches of leaves bound into it section by
 * section round the ring. The pointer picks a section by its angle round
 * the ring: every section up to it fills with leaves, staggered from the
 * pointer, and the ones past it empty back to bare wire. At rest five
 * sections are filled and the newest bunch is bright. The slider is the
 * stagger.
 *
 * The pattern: one of many round a ring; the hit is the pointer's angle on a
 * fixed plane through the frame.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, RO = 44, RI = 24, FZ = 3, REST = 4, A0 = -Math.PI / 2;
const disc = (r, n = 48) => circ(r, n);
function ell(cx, cy, a, b, rot, n = 20) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, x = a * Math.cos(t), y = b * Math.sin(t);
    let nx = Math.cos(t) / a, ny = Math.sin(t) / b; const l = Math.hypot(nx, ny); nx /= l; ny /= l;
    out.push({ u: cx + x * c - y * s, v: cy + x * s + y * c, nu: nx * c - ny * s, nv: nx * s + ny * c });
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.15);
  fit(C, disc(RO + 1).map((q) => [q.u, q.v, 0]).concat(disc(RO - 4).map((q) => [q.u, q.v, 14])), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(RO), disc(RO - 1.6), 0, FZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(RI), FZ)) + poly(ringAt(P, disc((RO + RI) / 2), FZ)) }, g);
  // the clamps that split the ring into sections
  let cl = "";
  for (let k = 0; k < N; k++) { const a = A0 + (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); cl += seg(P(RI * c, RI * s, FZ), P((RO - 2) * c, (RO - 2) * s, FZ)); }
  mk("path", { class: "nf lo", d: cl }, g);

  // three leaf bunches per section, laid along the ring
  const leaves = [], secs = [];
  for (let k = 0; k < N; k++) secs.push({ k, f: tween(k <= REST ? 1 : 0), parts: [] });
  for (let k = 0; k < N; k++) for (let j = 0; j < 3; j++) {
    const a = A0 + ((k + 0.2 + j * 0.3) / N) * Math.PI * 2, r = [36, 30, 37][j], h = [6, 5, 7][j];
    leaves.push({ k, a, r, h, x: r * Math.cos(a), y: r * Math.sin(a) });
  }
  leaves.sort((p, q) => p.x + p.y - (q.x + q.y));
  for (const lf of leaves) { lf.s = solid(g); secs[lf.k].parts.push(lf); }

  const last = new Array(N).fill(NaN);
  function draw(sec, f) {
    if (f === last[sec.k]) return;
    last[sec.k] = f;
    for (const lf of sec.parts) {
      if (f < 0.02) put(lf.s, { sil: "", crease: "" });
      if (f < 0.02) continue;
      const sc = 0.35 + 0.65 * f, rot = lf.a + Math.PI / 2 + 0.5 * (lf.r % 3 - 1);
      put(lf.s, prism(P, front, ell(lf.x, lf.y, 9.5 * sc, 3.8 * sc, rot), ell(lf.x, lf.y, 9.5 * sc - 1.2, 3.8 * sc - 1.2, rot), FZ, FZ + 1 + lf.h * f));
    }
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of secs) { draw(s, tval(s.f, now)); if (!tdone(s.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, FZ + 5), r = Math.hypot(x, y);
    if (r < RI - 8 || r > RO + 8) return -1;
    let a = Math.atan2(y, x) - A0; while (a < 0) a += Math.PI * 2;
    return Math.min(N - 1, Math.floor((a / (Math.PI * 2)) * N));
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, upto = a < 0 ? REST : a;
    act = a;
    secs.forEach((s) => {
      tset(s.f, s.k <= upto ? 1 : 0, now, from < 0 ? 0 : Math.abs(s.k - from) * stag);
      for (const lf of s.parts) lf.s.sil.classList.toggle("hi", s.k === upto);
    });
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / N) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wreathframe",
  means: "A wire wreath ring in eight sections: every section up to the pointer fills with leaf bunches, the rest stay bare wire.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[298, 222], [229, 105], [102, 124], null],
  mount,
});
