/**
 * Paydaypayroll: a staff pigeonhole cabinet, two rows of six cubbies, with a
 * conveyor running along its front carrying six pay envelopes upright. The
 * pointer picks an envelope: it lifts off the belt and posts itself into its
 * staff cubby, bright, while its neighbours hop, staggered from it. At rest
 * the third envelope is already posted and bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the envelope whose
 * resting middle is nearest the pointer's x on screen; paint order follows
 * the envelopes' depth.
 */
const {
  Cam, fit, facing, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, FAV = 2, YB = 34, YC = 17, ZB = 10, ZC = 32.5, EW = 7, EH = 9;
const ex = (k) => 10 + k * 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-6, -4, -4], [126, 46, -4], [126, -4, -4], [-6, 46, -4], [0, 0, 60], [120, 0, 60]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  block(-6, -4, 126, 46, -4, 0, 3, 1.4);
  block(0, 0, 120, 16, 0, 58, 2, 1);
  let cub = "";
  for (let k = 0; k < N; k++) for (const [z0, z1] of [[6, 26], [32, 52]]) {
    const x0 = ex(k) - 8, x1 = ex(k) + 8;
    cub += poly([P(x0, 16, z0), P(x1, 16, z0), P(x1, 16, z1), P(x0, 16, z1)]) + open([P(x0 + 2, 16, z0), P(x0 + 2, 16, z1 - 2), P(x1, 16, z1 - 2)]);
  }
  mk("path", { class: "nf lo", d: cub }, g);
  block(-4, 28, 124, 42, 0, ZB, 7, 1.4);
  let slats = "";
  for (let x = 6; x < 118; x += 10) slats += seg(P(x, 30, ZB), P(x, 40, ZB));
  mk("path", { class: "nf lo", d: slats }, g);
  const eg = mk("g", {}, g);
  const envs = Array.from({ length: N }, (_, k) => {
    const el = solid(eg), flap = mk("path", { class: "nf lo" }, el.g);
    return { k, el, flap, p: tween(k === FAV ? 1 : 0), last: "" };
  });

  function draw(e, p) {
    const key = p.toFixed(3);
    if (key === e.last) return;
    e.last = key;
    const x = ex(e.k), y = lerp(YB, YC, Math.min(1, p * 1.25)), z = lerp(ZB, ZC, p) + Math.sin(Math.PI * Math.min(1, p)) * 6;
    const [r, i] = rings(x - EW, y, x + EW, y + 1.5, 0.6, 0.3);
    put(e.el, prism(P, front, r, i, z, z + EH));
    e.flap.setAttribute("d", open([P(x - EW + 0.6, y + 1.5, z + EH - 0.6), P(x, y + 1.5, z + EH - 4.5), P(x + EW - 0.6, y + 1.5, z + EH - 0.6)]));
  }
  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const e of envs) { draw(e, tval(e.p, now)); if (!tdone(e.p, now)) moving = true; }
    const order = envs.slice().sort((a, b) => (ex(a.k) - tval(a.p, now) * 17) - (ex(b.k) - tval(b.p, now) * 17));
    const key = order.map((e) => e.k).join();
    if (key !== painted) { painted = key; for (const e of order) eg.appendChild(e.el.g); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = envs.map((e) => P(ex(e.k), YB, ZB + EH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    envs.forEach((e, k) => {
      const d = Math.abs(k - a);
      const p = a < 0 ? (k === FAV ? 1 : 0) : d === 0 ? 1 : d === 1 ? 0.22 : d === 2 ? 0.08 : 0;
      tset(e.p, p, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      e.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "staff " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "paydaypayroll",
  means: "Pay envelopes on a conveyor by staff pigeonholes: the one under the pointer posts itself into its cubby, neighbours hop.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[120, 200], [200, 220], [280, 240], null],
  mount,
});
