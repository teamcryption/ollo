/**
 * Steam calliope: a rounded boiler box with a steam manifold along its top,
 * a row of brass whistles graded in height standing on it, each a stem, a
 * cup and a bell with a knob, and a keyboard shelf along its front. The
 * pointer picks a whistle by where it stands: every whistle up to it puffs
 * steam and its key goes down, spreading out from the pointer. At rest one
 * whistle simmers, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the whistle
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, prism, proj, rings, poly, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, X0 = 14, STEP = 15, YW = 15, TOPZ = 33, H = [52, 45, 39, 33, 28, 23, 18, 14];
const FAV = 2, REST = 0.45, S = 1.72;
const top = (i) => TOPZ + 9 + H[i];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [128, 0, 0], [0, 40, 0], [128, 40, 0], [X0, YW, top(0) + 40], [X0 + 7 * STEP, YW, top(N - 1) + 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the boiler box, its gauge and firebox door on the near end, the manifold on top
  const body = block(g, 0, 0, 128, 30, 6, 1.6, 0, 30);
  const gauge = [], door = [];
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; gauge.push(P(128, 15 + 4.5 * Math.cos(a), 22 + 4.5 * Math.sin(a))); }
  for (const [y, z] of [[7, 4], [23, 4], [23, 13], [7, 13]]) door.push(P(128, y, z));
  mk("path", { class: "nf lo", d: poly(gauge) + poly(door) }, body.g);
  block(g, 4, 9, 124, 21, 5, 1, 30, TOPZ);

  // whistles far to near along x: stem, cup, bell, knob, then its steam
  const ws = H.map((h, i) => {
    const x = X0 + i * STEP, wg = mk("g", {}, g), z = TOPZ;
    block(wg, x - 1.6, YW - 1.6, x + 1.6, YW + 1.6, 1.6, 0.5, z, z + 6);
    block(wg, x - 4.2, YW - 4.2, x + 4.2, YW + 4.2, 4.2, 1, z + 6, z + 8);
    const bell = block(wg, x - 4.4, YW - 4.4, x + 4.4, YW + 4.4, 4.4, 1, z + 9, top(i));
    block(wg, x - 1.4, YW - 1.4, x + 1.4, YW + 1.4, 1.4, 0.5, top(i), top(i) + 3);
    const puffs = [2, 1, 0].map((j) => ({ j, el: mk("ellipse", {}, wg) }));
    return { i, x, bell, puffs, p: tween(i === FAV ? REST : 0), last: NaN };
  });

  // the keyboard shelf in front, a key under each whistle
  block(g, 6, 30, 122, 41, 2, 0.8, 12, 15);
  const keys = ws.map((w) => ({ el: solid(g), x: w.x, last: NaN }));

  function draw(w, k, p) {
    if (p === w.last) return;
    w.last = p;
    for (const { j, el } of w.puffs) {
      const c = P(w.x - j * 1.5, YW - j * 2.5, top(w.i) + 4 + p * (6 + j * 10)), r = p < 0.02 ? 0 : p * (4.4 + j * 2.3) * S;
      el.setAttribute("cx", c[0]); el.setAttribute("cy", c[1]); el.setAttribute("rx", r); el.setAttribute("ry", r * 0.82);
    }
    const [o, i] = rings(k.x - 5.6, 31.5, k.x + 5.6, 38.5, 1.2, 0.5), dz = 1.4 * Math.min(1, p * 1.6);
    put(k.el, prism(P, front, o, i, 15 - dz * 0.4, 17.6 - dz));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    ws.forEach((w, k) => { draw(w, keys[k], tval(w.p, now)); if (!tdone(w.p, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  /** The whistle whose resting middle is nearest the pointer's x on screen; -1 off the calliope. */
  const mids = ws.map((w) => P(w.x, YW, (TOPZ + top(w.i)) / 2));
  const yTop = Math.min(...ws.map((w) => P(w.x, YW, top(w.i) + 20)[1])), yBot = P(128, 41, 0)[1];
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && sy > yTop && sy < yBot ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    ws.forEach((w, k) => {
      const p = a < 0 ? (k === FAV ? REST : 0) : k <= a ? 1 - (a - k) * 0.07 : 0;
      tset(w.p, p, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      w.bell.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " notes" : " note");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "calliope",
  means: "A steam calliope: every whistle up to the one under the pointer puffs steam and its key goes down, spreading from the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[145, 106], [218, 170], [273, 215], null],
  mount,
});
