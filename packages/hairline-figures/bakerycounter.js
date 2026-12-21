/**
 * Bakery counter: a long serving counter with four bread trays in its front,
 * a tall bread rack behind it with loaves on its shelves, and a glass cake
 * case on the counter top. The pointer picks a tray by where it is along the
 * counter: that tray slides out with its loaves, and the trays beside it
 * slide a little, staggered from it. At rest one tray is out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); hit by each tray's rest
 * centre on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, TW = 34, STEP = 42, X0 = 8, CX1 = 176, CY = 40, CH = 38, OUT = 42, FAV = 2;
const REST = [3, 5, 24, 3];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.4);
  fit(C, [[0, -36, 0], [CX1, -36, 0], [0, CY + 48, 0], [CX1, CY + 48, 0], [10, -34, 92], [80, -12, 92], [CX1, 20, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a loaf: a rounded foot tapering to a crown
  const loaf = (parent, x, y, z, w, l, h) => {
    const s = solid(parent);
    const foot = rrect(x - w / 2, y - l / 2, x + w / 2, y + l / 2, Math.min(w, l) / 2.2, 6);
    const top = rrect(x - w / 2 + 2, y - l / 2 + 2, x + w / 2 - 2, y + l / 2 - 2, Math.min(w, l) / 2.2 - 2, 6);
    s.sil.setAttribute("d", poly(hull(ringAt(P, foot, z).concat(ringAt(P, top, z + h)))));
    s.cr.setAttribute("d", poly(ringAt(P, rrect(x - 1, y - l / 2 + 3, x + 1, y + l / 2 - 3, 1, 3), z + h)));
    return s;
  };

  // the bread rack behind: back posts, shelves of loaves, front posts
  const post = (x, y) => put(solid(g), prism(P, front, ...rings(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 1, 0.5), 0, 90));
  post(10, -34); post(80, -34);
  for (const z of [44, 66, 88]) {
    put(solid(g), prism(P, front, ...rings(10, -34, 80, -12, 2, 1.2), z - 2, z));
    for (let i = 0; i < 4; i++) loaf(g, 20 + i * 17, -23, z, 13, 18, 6);
  }
  post(10, -12); post(80, -12);

  // the counter and its tray slots
  const body = solid(g);
  put(body, prism(P, front, ...rings(0, 0, CX1, CY, 4, 1.8), 0, CH));
  const slots = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP;
    slots.push(poly([P(x - 1, CY, 15), P(x + TW + 1, CY, 15), P(x + TW + 1, CY, 26), P(x - 1, CY, 26)]));
  }
  mk("path", { class: "nf lo", d: slots.join("") }, body.g);

  // the cake case: a cake on a stand under a glass box
  put(solid(g), prism(P, front, disc(140, 20, 12), disc(140, 20, 10), CH, CH + 2));
  put(solid(g), prism(P, front, disc(140, 20, 2), null, CH + 2, CH + 8));
  put(solid(g), prism(P, front, disc(140, 20, 13), disc(140, 20, 11.5), CH + 8, CH + 10));
  put(solid(g), prism(P, front, disc(140, 20, 10), disc(140, 20, 8.5), CH + 10, CH + 20));
  const glass = solid(g);
  put(glass, prism(P, front, ...rings(118, 2, 164, 38, 3, 1.2), CH, CH + 28));
  glass.sil.classList.add("nf");

  // the trays: a lipped tray and two loaves each
  const trays = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, grp = mk("g", {}, g), t = solid(grp);
    const loaves = mk("g", {}, grp);
    trays.push({ k, x, t, loaves, grp, d: tween(REST[k]), last: NaN });
  }

  function draw(tr, d) {
    if (d === tr.last) return;
    tr.last = d;
    put(tr.t, prism(P, front, ...rings(tr.x, CY, tr.x + TW, CY + Math.max(d, 3), 1.5, 0.9), 17, 22));
    tr.loaves.replaceChildren();
    if (d > 21) { loaf(tr.loaves, tr.x + 9, CY + d - 10, 20, 12, 16, 6); loaf(tr.loaves, tr.x + 25, CY + d - 10, 20, 12, 16, 6); }
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const tr of trays) { draw(tr, tval(tr.d, now)); if (!tdone(tr.d, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = trays.map((tr) => P(tr.x + TW / 2, CY, 20));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    trays.forEach((tr, k) => {
      const dd = Math.abs(k - a), d = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 14 : 3;
      tset(tr.d, d, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      tr.t.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tray " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bakerycounter",
  means: "A bakery counter with a bread rack and cake case: the tray under the pointer slides out with its loaves, neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[124, 168], [165, 189], [249, 230], null],
  mount,
});
