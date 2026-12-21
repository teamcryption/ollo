/**
 * AI scan analysis: a light box with a chest scan laid across its panel in
 * five strips, ribs marked on each, and a scanning bar on two posts that
 * rides across it. The pointer picks a strip: the bar slides over it and
 * the strip lifts toward the bar, its neighbours a little after it. At rest
 * the bar sits over the second strip, half lifted and bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the strip
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, TX = 8, TS = 15, TW = 13.5, BOX = 14, LIFT = 11, BZ = 32, FAV = 1, X1 = 90;
const CONF = [41, 87, 63, 95, 22];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, -5, 0], [X1, 55, 0], [X1, -5, 0], [0, 55, 0], [0, -5, BZ + 4], [X1, -5, BZ + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  const backPost = solid(g);
  // the light box: a cabinet with its glowing panel framed on top
  const lb = box(solid(g), 0, 0, X1, 50, 5, 1.5, 0, BOX);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(4, 4, X1 - 4, 46, 3, 4), BOX)) }, lb.g);

  const strips = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    strips.push({ k, x: TX + k * TS, el: solid(grp), ribs: mk("path", { class: "nf lo" }, grp), z: tween(k === FAV ? 5 : 0), last: NaN });
  }
  function drawStrip(s, z) {
    if (z === s.last) return;
    s.last = z;
    const zt = BOX + z + 1.4;
    box(s.el, s.x, 8, s.x + TW, 42, 1.4, 0.6, BOX + z, zt);
    const r = [];
    for (let y = 13; y < 40; y += 5.2) r.push(open([P(s.x + 2, y + 1.6, zt), P(s.x + TW / 2, y, zt), P(s.x + TW - 2, y + 1.6, zt)]));
    s.ribs.setAttribute("d", r.join(""));
  }

  // the scanning bar on its two posts
  const frontPost = solid(g), bar = solid(g);
  const bx = tween(TX + FAV * TS + TW / 2);
  let bLast = NaN;
  function drawBar(x) {
    if (x === bLast) return;
    bLast = x;
    box(backPost, x - 2.2, -5, x + 2.2, -1, 1.2, 0.5, 0, BZ);
    box(frontPost, x - 2.2, 51, x + 2.2, 55, 1.2, 0.5, 0, BZ);
    box(bar, x - 3, -5.5, x + 3, 55.5, 2, 0.8, BZ, BZ + 4);
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(bx, now);
    strips.forEach((s) => { drawStrip(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; });
    drawBar(tval(bx, now));
    return moving;
  });
  bag.add(B.unregister);

  const mids = strips.map((s) => P(s.x + TW / 2, 25, BOX));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 15 && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), tg = a < 0 ? FAV : a, from = a >= 0 ? a : act;
    act = a;
    tset(bx, TX + tg * TS + TW / 2, now, 0);
    strips.forEach((s, k) => {
      const d = Math.abs(k - tg), z = a < 0 ? (k === FAV ? 5 : 0) : d === 0 ? LIFT : d === 1 ? 3.5 : d === 2 ? 1 : 0;
      tset(s.z, z, now, from < 0 ? 0 : d * stag);
      s.el.sil.classList.toggle("hi", k === tg);
    });
    read.textContent = a < 0 ? "rest" : CONF[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aimedical",
  means: "AI scan analysis: a scanning bar rides over a chest scan on a light box and lifts the strip under the pointer for a closer read.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[148, 151], [200, 176], [226, 189], null],
  mount,
});
