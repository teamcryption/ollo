/**
 * Melodica: a long rounded case with a raised air chamber along its back, its
 * top slotted with a grille and an air-release button, a blowing nozzle out
 * of the left end, and a keyboard along the front: thirteen white keys and
 * nine raised black ones. The pointer plays: the keys near it press down,
 * each on its own spring, the one under it deepest and bright. At rest one
 * key is held. The slider is the reach, in key widths.
 *
 * The pattern: a continuous field along one row (pianokeys); the hit is on
 * the plane of the keys' resting tops, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, prism, proj, facing, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NW = 13, WW = 8.6, X0 = 10, W = X0 * 2 + NW * WW, D = 46, KY0 = 15, KY1 = 43, CZ = 10, KH = 6;
const BLK = [0, 1, 3, 4, 5], FAV = "w6", DW = 7, DB = 4.5;
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.38 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * WW, over = null;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-22, 0, 0], [W, D, 0], [W, 0, 0], [-22, D, 0], [0, 0, 22], [W, 0, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the nozzle: a horizontal tube out of the left end, with a flared tip
  const tube = (x0, x1, r0, r1, cy, cz) => {
    const pts = [];
    for (let k = 0; k < 24; k++) { const f = (k / 24) * Math.PI * 2; pts.push(P(x0, cy + Math.cos(f) * r0, cz + Math.sin(f) * r0), P(x1, cy + Math.cos(f) * r1, cz + Math.sin(f) * r1)); }
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  };
  tube(-21, -15, 2.2, 2.2, 8, 15);
  tube(-16, 1, 4, 3.4, 8, 15);
  // the case, the air chamber with its grille and button
  block(0, 0, W, D, 9, 1.6, 0, CZ);
  const ch = block(2, 2, W - 2, 13, 5, 1.2, CZ, CZ + 8);
  let gr = "";
  for (let x = 30; x < W - 24; x += 7) gr += seg(P(x, 5.5, CZ + 8), P(x + 3.5, 5.5, CZ + 8)) + seg(P(x, 9.5, CZ + 8), P(x + 3.5, 9.5, CZ + 8));
  mk("path", { class: "nf lo", d: gr }, ch.g);
  put(solid(g), prism(P, front, circ(3.2, 24).map((q) => ({ ...q, u: q.u + W - 14, v: q.v + 7.5 })), circ(2.2, 24).map((q) => ({ ...q, u: q.u + W - 14, v: q.v + 7.5 })), CZ + 8, CZ + 10.5));

  const keys = [];
  for (let k = 0; k < NW; k++) {
    const x0 = X0 + k * WW + 0.4, x1 = X0 + (k + 1) * WW - 0.4;
    keys.push({ id: "w" + k, n: k + 1, cx: (x0 + x1) / 2, x0, x1, y1: KY1, z0: CZ, z1: CZ + KH, dmax: DW, b: 0.8 });
  }
  for (let k = 0; k < NW - 1; k++) {
    if (!BLK.includes(k % 7)) continue;
    const cx = X0 + (k + 1) * WW;
    keys.push({ id: "b" + k, n: 0, cx, x0: cx - 2.4, x1: cx + 2.4, y1: KY0 + 16, z0: CZ + KH - 0.5, z1: CZ + KH + 3.5, dmax: DB, b: 0.6 });
  }
  for (const key of keys) {
    [key.ring, key.inner] = rings(key.x0, KY0, key.x1, key.y1, 1.1, key.b);
    key.rest = key.id === FAV ? key.dmax * 0.8 : 0;
    key.sp = spring(key.rest, { eps: 0.02 });
    key.el = solid(g);
    key.drawn = NaN;
  }

  function draw(key) {
    const d = clamp(key.sp.x, 0, key.dmax);
    if (d === key.drawn) return;
    key.drawn = d;
    put(key.el, prism(P, front, key.ring, key.inner, key.z0 - d, key.z1 - d));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const key of keys) { if (stepS(key.sp, dt)) m = true; draw(key); }
    return m;
  });
  bag.add(B.unregister);

  function under([x, y]) {
    if (y < KY0 + 17) { const b = keys.find((k) => k.id[0] === "b" && x >= k.x0 - 0.5 && x <= k.x1 + 0.5); if (b) return b; }
    return keys[clamp(Math.floor((x - X0) / WW), 0, NW - 1)];
  }

  function retarget() {
    const hit = over ? under(over) : null;
    let n = 0;
    for (const key of keys) {
      if (!over) key.sp.t = key.rest;
      else key.sp.t = key === hit ? key.dmax : key.dmax * 0.8 * falloff(Math.abs(key.cx - over[0]) / RAD);
      if (over && key.sp.t > key.dmax * 0.3) n++;
      key.el.sil.classList.toggle("hi", over ? key === hit : key.id === FAV);
    }
    read.textContent = hit ? n + " down" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], CZ + KH);
      over = x > X0 - 4 && x < W - X0 + 4 && y > KY0 - 6 && y < D + 12 ? [clamp(x, X0, W - X0 - 0.01), y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * WW; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "melodica",
  means: "A melodica with its nozzle and air chamber: the keys near the pointer press down, the one under it deepest.",
  rules: [1, 3, 5, 9],
  range: [1, 3.5, 5],
  tour: [[134, 127], [206, 162], [277, 198], null],
  mount,
});
