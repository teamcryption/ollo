/**
 * Speed frame: a long low frame carrying a row of six spindles, each a
 * bobbin of roving inside a two-legged flyer. The pointer picks a spindle by
 * where it stands: its flyer swings round and its bobbin fills fat with
 * roving, and the spindles beside it follow less, staggered from it. At rest
 * the bobbins are filled unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the spindle
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, lerp, open, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 19, R0 = 3, R1 = 7, FR = 8.5, BZ = 8, H = 36, W = 24;
const L = 12 + (N - 1) * STEP + 12, YC = W / 2;
const REST = [0.35, 0.7, 0.5, 0.95, 0.25, 0.6], FAV = 3, RPM = [940, 950, 960, 970, 980, 990];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [0, YC, BZ + H + 6], [L, YC, BZ + H + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  box(solid(g), 0, 0, L, W, 0, BZ, 5, 2);
  mk("path", { class: "nf lo", d: seg(P(4, W, BZ - 3), P(L - 4, W, BZ - 3)) }, g);

  const sp = [];
  for (let k = 0; k < N; k++) {
    const x = 12 + k * STEP, grp = mk("g", {}, g);
    const back = mk("path", { class: "nf" }, grp), bob = solid(grp), fr = mk("path", { class: "nf" }, grp);
    sp.push({ k, x, back, bob, fr, f: tween(REST[k]), last: NaN });
  }

  function draw(s, f) {
    if (f === s.last) return;
    s.last = f;
    const r = lerp(R0, R1, f), zt = BZ + H - 6;
    box(s.bob, s.x - r, YC - r, s.x + r, YC + r, BZ + 2, zt, r, 0.9);
    const a = 0.4 + f * Math.PI * 1.6, legs = [a, a + Math.PI].map((t) => [s.x + FR * Math.cos(t), YC + FR * Math.sin(t)]);
    legs.sort((p, q) => p[0] + p[1] - (q[0] + q[1]));
    const leg = ([x, y]) => seg(P(x, y, BZ + 6), P(x, y, BZ + H));
    const top = open([P(legs[0][0], legs[0][1], BZ + H), P(s.x, YC, BZ + H + 3), P(legs[1][0], legs[1][1], BZ + H)]);
    s.back.setAttribute("d", leg(legs[0]));
    s.fr.setAttribute("d", leg(legs[1]) + top + seg(P(s.x, YC, zt), P(s.x, YC, BZ + H + 5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of sp) { draw(s, tval(s.f, now)); if (!tdone(s.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = sp.map((s) => P(s.x, YC, BZ + H / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    sp.forEach((s, k) => {
      const d = Math.abs(k - a);
      tset(s.f, a < 0 ? REST[k] : Math.max(0.1, 1 - d * 0.28), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.bob.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : RPM[a] + " rpm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "speedframe",
  means: "A speed frame: the flyer under the pointer swings round and its bobbin fills with roving, its neighbours following less.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[131, 127], [214, 169], [269, 196], null],
  mount,
});
