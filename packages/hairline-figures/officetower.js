/**
 * Office tower: a glass tower of nine floor plates over a recessed lobby with
 * a canopy, on a plaza, crowned by a plant room and a mast. The pointer picks
 * a floor by where it stands on the tower's near walls: the floors fan open
 * around it, the widest gap above it, smaller gaps further off, staggered
 * from it. At rest the stack sits slightly open at one bright floor.
 * The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle); the hit is on the rest pose.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, F = 10, X = 44, Y = 44, ZB = 2, ZL = 16, H = ZL + N * F, FAV = 5;
const FALL = [11, 4.5, 2, 0.8];
const gapAt = (j, a) => (a < 0 ? (j === FAV ? 5 : Math.abs(j - FAV) === 1 ? 1.5 : 0) : FALL[Math.min(3, Math.abs(j - a))]);
const offs = (a) => { const o = [0]; for (let k = 1; k <= N; k++) o.push(o[k - 1] + gapAt(k - 1, a)); return o; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.64);
  fit(C, [[-14, -14, 0], [X + 14, -14, 0], [X + 14, Y + 14, 0], [-14, Y + 14, 0], [X / 2, Y / 2, H + 30 + 26]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const re = (s, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  const flat = (pts, r = 0.7) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));

  box(g, -14, -14, X + 14, Y + 14, 0, ZB, 7, 1.8);
  box(g, 3, 3, X - 3, Y - 3, ZB, ZL, 1, 1);
  let lob = "";
  for (const x of [6, 28]) lob += flat([[x, Y - 3, ZB + 1], [x + 10, Y - 3, ZB + 1], [x + 10, Y - 3, ZL - 2], [x, Y - 3, ZL - 2]]);
  for (const y of [6, 18, 30]) lob += flat([[X - 3, y, ZB + 1], [X - 3, y + 9, ZB + 1], [X - 3, y + 9, ZL - 2], [X - 3, y, ZL - 2]]);
  mk("path", { class: "nf lo", d: lob }, g);
  mk("path", { class: "nf", d: flat([[17, Y - 3, ZB], [27, Y - 3, ZB], [27, Y - 3, ZL - 4], [17, Y - 3, ZL - 4]]) + seg(P(22, Y - 3, ZB), P(22, Y - 3, ZL - 4)) }, g);
  box(g, 14, Y - 3, 30, Y + 8, ZL - 4, ZL - 2.6, 1, 0.7);

  const fl = [], o0 = offs(-1);
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    fl.push({ k, plate: solid(grp), glass: solid(grp), mul: mk("path", { class: "nf lo" }, grp), s: tween(o0[k]), last: NaN });
  }
  const rg = mk("g", {}, g), crown = solid(rg), plant = solid(rg), mast = solid(rg), roof = { s: tween(o0[N]), last: NaN };
  const disc = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + 30, v: q.v + 30 }));

  function draw(f, o) {
    const z0 = ZL + f.k * F + o;
    re(f.plate, -1.5, -1.5, X + 1.5, Y + 1.5, z0, z0 + 1.6, 1.4, 0.7);
    re(f.glass, 0, 0, X, Y, z0 + 1.6, z0 + F, 1, 0.9);
    let d = "";
    for (let t = 7.3; t < X - 1; t += 7.3) d += seg(P(t, Y, z0 + 1.6), P(t, Y, z0 + F)) + seg(P(X, t, z0 + 1.6), P(X, t, z0 + F));
    f.mul.setAttribute("d", d);
  }
  function drawRoof(o) {
    const z = ZL + N * F + o;
    re(crown, -1.5, -1.5, X + 1.5, Y + 1.5, z, z + 3, 1.4, 1.2);
    re(plant, 8, 8, 26, 30, z + 3, z + 11, 1.2, 1);
    put(mast, prism(P, front, disc(1.6), disc(0.9), z + 3, z + 26));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of fl) { const o = tval(f.s, now); if (o !== f.last) { draw(f, o); f.last = o; } if (!tdone(f.s, now)) moving = true; }
    const o = tval(roof.s, now); if (o !== roof.last) { drawRoof(o); roof.last = o; } if (!tdone(roof.s, now)) moving = true;
    return moving;
  });
  bag.add(B.unregister);

  const [cx, cy] = P(X, Y, 0);
  function hit([sx, sy]) {
    const dx = Math.abs(sx - cx), z = (cy - dx / 2 - sy) / kz;
    if (dx > 70 || z < ZL - 2 || z > H + 4) return -1;
    return Math.max(0, Math.min(N - 1, Math.floor((z - ZL) / F)));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, o = offs(a);
    act = a;
    for (const f of fl) {
      tset(f.s, o[f.k], now, from < 0 ? 0 : Math.abs(f.k - from) * stag);
      f.plate.sil.classList.toggle("hi", f.k === (a < 0 ? FAV : a));
    }
    tset(roof.s, o[N], now, from < 0 ? 0 : Math.abs(N - from) * stag);
    read.textContent = a < 0 ? "rest" : "floor " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "officetower",
  means: "A glass office tower: its floor plates fan open around the floor under the pointer, widest above it, narrower further off.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[226, 200], [228, 140], [176, 112], null],
  mount,
});
