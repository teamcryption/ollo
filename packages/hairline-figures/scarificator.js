/**
 * Scarificator: a bleeding box with a row of six curved blades sheathed in
 * slots across its lid and a trigger button at its end. The pointer picks a
 * blade by where it stands: the trigger fires, that blade flicks out to full
 * depth and the others follow, less, staggered from it. At rest the blades
 * show a low uneven wave and the trigger is bright. The slider is the depth.
 *
 * The pattern: one of many in a single row (riffle), picked by rest screen x.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 72, D = 40, H = 30, N = 6, SP = 9, R = 16, MAX = 10, T = 1.4;
const X0 = 10, REST = [2.5, 4, 3, 1.5, 2.2, 1];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 3);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, H + MAX + 2], [W, D, H + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, H));
  // the slots the blades sit in
  const chord = Math.sqrt(R * R - (R - MAX) * (R - MAX));
  const slots = [];
  for (let k = 0; k < N; k++) { const x = X0 + k * SP + T / 2; slots.push(open([P(x, D / 2 - chord, H), P(x, D / 2 + chord, H)])); }
  mk("path", { class: "nf lo", d: slots.join("") }, g);

  const blades = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * SP;
    blades.push({ k, x, el: mk("path", { class: "sil" }, g), h: tween(REST[k]), last: NaN });
  }
  const trig = solid(g);
  put(trig, prism(P, front, disc(W - 7, D / 2, 3.6), disc(W - 7, D / 2, 2.6), H, H + 5));

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    if (h < 0.3) { b.el.setAttribute("d", ""); return; }
    const zc = H + h - R, pts = [];
    const dy = Math.sqrt(R * R - (H - zc) * (H - zc));
    const prof = [[D / 2 - dy, H], [D / 2 + dy, H]];
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI, y = D / 2 + R * Math.cos(t), z = zc + R * Math.sin(t);
      if (z > H) prof.push([y, z]);
    }
    for (const [y, z] of prof) pts.push(P(b.x, y, z), P(b.x + T, y, z));
    b.el.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of blades) { draw(b, tval(b.h, now)); if (!tdone(b.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = blades.map((b) => P(b.x, D / 2, H));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    blades.forEach((b, k) => {
      const dd = Math.abs(k - a), h = a < 0 ? REST[k] : MAX * (depth / 5) * Math.max(0.35, 1 - dd * 0.22);
      tset(b.h, h, now, from < 0 ? 0 : dd * 40);
      b.el.classList.toggle("hi", k === a);
    });
    trig.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : depth.toFixed(1) + " mm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "scarificator",
  means: "A bleeding box with six sheathed blades: the trigger fires and the blade under the pointer flicks out, the rest following.",
  rules: [1, 2, 3, 5],
  range: [2, 4, 5],
  tour: [[165, 100], [202, 118], [238, 136], null],
  mount,
});
