/**
 * Last-mile delivery: a street on one slab. Four narrow houses stand in a
 * row, each with its own roof and a doorstep; a van stands in the road and a
 * hand trolley on the pavement with the day's parcels. The pointer picks a
 * door: the trolley rolls there, the van crawls after it, and a parcel hops
 * off to every step passed, staggered from it. At rest it waits at the third
 * door with two parcels left behind it, the last one bright. The slider is how high
 * a parcel hops.
 *
 * The pattern: one of many in a single row; the pick is the door whose
 * middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, HW = 31, W = N * HW, D = 112, HY = 20, KERB = 56, HZ = [46, 54, 42, 50], ROOF = [0, 1, 2, 0];
const DOOR = [0, 1, 2, 3].map((k) => k * HW + 20), SIZE = [[12, 9, 10], [11, 9, 8], [13, 10, 9], [11, 9, 10]], TY = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let hop = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-2, D, 0], [W + 2, 0, 0], [W + 2, D, -4], [0, 0, 62], [HW * 2, 0, 74]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // a rounded box, a line, the hull of a warped box, and shapes on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const slab = (f, u0, u1, v0, v1, d0, d1) => poly(hull([u0, u1].flatMap((u) => [v0, v1].flatMap((v) => [d0, d1].map((d) => f(u, v, d))))));
  const bar = (p, a, b, w = 1) => ln(p, poly(hull([a, b].flatMap(([x, y, z]) => [[-w, -w, -w], [w, -w, -w], [w, w, -w], [-w, w, -w], [-w, -w, w], [w, -w, w], [w, w, w], [-w, w, w]].map(([i, j, k]) => P(x + i, y + j, z + k))))), "sil");
  const onY = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const onX = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing: its outline from a profile of [radius, height], foot to top
  const turned = (p, x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 19 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 18), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    const s = solid(p); put(s, { sil: poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), crease: open(arc(e, 0, 180)) }); return s;
  };
  box(g, -2, -2, W + 2, D, -4, 0, 3, 1.4);
  box(g, -1, -1, W + 1, KERB, 0, 2, 2, 1);
  ln(g, Array.from({ length: 5 }, (_, k) => poly([P(6 + k * 25, 106, 0), P(18 + k * 25, 106, 0), P(18 + k * 25, 108, 0), P(6 + k * 25, 108, 0)])).join(""));

  // the houses, left to right: a gable to the street, a stepped gable, a hipped roof with a dormer
  for (let k = 0; k < N; k++) {
    const x0 = k * HW + 0.4, x1 = x0 + HW - 0.8, m = (x0 + x1) / 2, h = HZ[k], rise = 14;
    const face = ROOF[k] === 0 ? [[x0, h], [m, h + rise], [x1, h]]
      : ROOF[k] === 1 ? [[x0, h], [x0 + 5, h], [x0 + 5, h + 5], [x0 + 10, h + 5], [x0 + 10, h + 10], [x1 - 10, h + 10], [x1 - 10, h + 5], [x1 - 5, h + 5], [x1 - 5, h], [x1, h]] : [[x0, h], [x1, h]];
    if (ROOF[k] === 2) {
      ln(g, poly(hull([P(x0, 2, 2), P(x1, 2, 2), P(x1, HY, 2), P(x0, HY, 2), P(x0, 2, h), P(x1, 2, h), P(x0, HY, h)])), "sil");
      ln(g, poly(fillet([P(x0 - 0.4, HY + 1, h), P(x1 + 0.4, HY + 1, h), P(x1 + 0.4, 2, h), P(x1 - 6, 8, h + 14), P(x0 + 6, 8, h + 14)], [1, 1, 1, 1, 1], 3)), "sil");
      ln(g, open([P(x1, HY + 1, h), P(x1 - 6, 9, h + 14)]));
      ln(g, poly([P(m - 5, 17, h + 2), P(m + 5, 17, h + 2), P(m + 5, 17, h + 9), P(m, 17, h + 13), P(m - 5, 17, h + 9)]), "sil"); ln(g, onY(m - 3, h + 3.4, m + 3, h + 8.6, 17, 0.6));
    } else {
      const prof = [[x0, 2], ...face, [x1, 2]], back = (y) => prof.map(([x, z]) => P(x, y, z));
      ln(g, poly(hull([P(x0, 2, 2), P(x1, 2, 2), P(x1, HY, 2), P(x0, HY, 2), P(x1, 2, h), P(x0, 2, h), P(x0, HY, h), P(m, 2, h + (ROOF[k] ? 10 : rise)), P(m, HY, h + (ROOF[k] ? 9 : rise))])), "sil");
      ln(g, poly(fillet(back(HY), prof.map(() => 0.8), 3)), "sil");
    }
    if (k !== 1) { box(g, x0 + 3, 4, x0 + 8, 9, h + 4, h + 19, 0.8, 0.6); if (ROOF[k] === 0) ln(g, poly(fillet([[x0, 2], ...face, [x1, 2]].map(([x, z]) => P(x, HY, z)), [1, 1, 1, 1, 1], 3)), "sil"); }
    // the door with its fanlight, the window beside it and two above
    const d = DOOR[k], win = (a, b, c, e) => ln(g, onY(a, c, b, e, HY, 0.8) + seg(P((a + b) / 2, HY, c), P((a + b) / 2, HY, e)), "");
    ln(g, k % 2 ? poly([P(d - 5, HY, 7), P(d - 5, HY, 22), ...Array.from({ length: 9 }, (_, i) => P(d - 5 * Math.cos(i * Math.PI / 8), HY, 22 + 5 * Math.sin(i * Math.PI / 8))), P(d + 5, HY, 7)]) : onY(d - 5, 7, d + 5, 27, HY, 0.8), "sil");
    ln(g, seg(P(d - 5, HY, 22), P(d + 5, HY, 22)) + seg(P(d + 2.6, HY, 14), P(d + 2.6, HY, 15.4)));
    win(x0 + 3, x0 + 11, 12, 24); win(x0 + 4, x0 + 12, 31, 41); win(x1 - 12, x1 - 4, 31, 41);
    box(g, d - 8, HY, d + 8, HY + 12, 2, 4.5, 1, 0.7);
    box(g, d - 7, HY, d + 7, HY + 8.6, 4.5, 7, 1, 0.7);
  }

  // what moves: the parcels left on steps, then the trolley with those still on it
  const move = mk("g", {}, g);
  const cart = { back: ln(move, "", "nf sil"), plate: solid(move), wheels: [ln(move, "", "sil"), ln(move, "", "sil")] }, tx = tween(DOOR[2]), vx = tween(1);
  const parcels = SIZE.map((s, k) => { const b = solid(move); return { k, s, b, tape: ln(b.g, ""), t: tween(k < 2 ? 1 : 0) }; });
  const wheel = (x, y, z, r) => Array.from({ length: 24 }, (_, i) => P(x + r * Math.cos(i * Math.PI / 12), y, z + r * Math.sin(i * Math.PI / 12)));
  // a parcel's place in the trolley's pile, the last door's at the bottom
  const pile = SIZE.map((_, k) => SIZE.slice(k + 1).reduce((z, s) => z + s[2] + 0.3, 6.6));
  let last = "", order = "";
  function draw(x, ts) {
    const key = x.toFixed(2) + ts.map((t) => t.toFixed(3));
    if (key === last) return;
    last = key;
    const [r, i] = rings(x - 8, TY - 6, x + 8, TY + 6, 1.5, 0.8);
    put(cart.plate, prism(P, front, r, i, 4.8, 6.4));
    cart.back.setAttribute("d", open(fillet([P(x - 8, TY - 5, 6), P(x - 10.5, TY - 5, 36), P(x - 10.5, TY + 5, 36), P(x - 8, TY + 5, 6)], [0, 4, 4, 0], 4)) + seg(P(x - 9, TY - 5, 20), P(x - 9, TY + 5, 20)));
    cart.wheels.forEach((w, k) => w.setAttribute("d", poly(wheel(x + (k ? 5 : -5), TY + 6.4, 4.4, 2.4))));
    parcels.forEach((p, k) => {
      const t = ts[k], [w, d, h] = p.s, cx = lerp(x, DOOR[k], t), cy = lerp(TY, HY + 5, t), z = lerp(pile[k], 7, t) + Math.sin(Math.PI * t) * hop;
      const [a, b] = rings(cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2, 0.8, 0.6);
      put(p.b, prism(P, front, a, b, z, z + h));
      p.tape.setAttribute("d", open([P(cx, cy - d / 2 + 0.4, z + h), P(cx, cy + d / 2, z + h), P(cx, cy + d / 2, z + h - 3)]));
    });
    // left on a step: behind the trolley, by x; still on it: the pile, bottom first
    const left = parcels.filter((p) => ts[p.k] > 0.6), on = parcels.filter((p) => ts[p.k] <= 0.6).reverse();
    const o = [...left.map((p) => p.b.g), cart.back, cart.plate.g, ...cart.wheels, ...on.map((p) => p.b.g)], ok = left.map((p) => p.k) + "|" + on.map((p) => p.k);
    if (ok !== order) { order = ok; for (const e of o) move.appendChild(e); }
  }

  // the van at the kerb, its nose to the right: cargo body, sloped cab, wheels, doors, lamps
  const van = mk("g", {}, svg);
  { const g = van, x0 = 0, x1 = 66, y0 = 76, y1 = 100, X = [[x0, 5], [x0, 33], [x0 + 46, 33], [x0 + 57, 20], [x1, 17], [x1, 5]];
    const side = (y, n = 0) => fillet(X.map(([x, z]) => P(x, y, z)), [3, 5, 6, 5, 5, 3].map((r) => r + n), 5);
    ln(g, poly(hull([...side(y0), ...side(y1)])), "sil");
    ln(g, open(side(y1 - 0.8).slice(6, 32)));
    ln(g, poly(fillet([P(x0 + 48.2, y0 + 2.5, 31.4), P(x0 + 48.2, y1 - 2.5, 31.4), P(x0 + 56.4, y1 - 2.5, 21.8), P(x0 + 56.4, y0 + 2.5, 21.8)], [2, 2, 2, 2], 3)) + onX(y0 + 3, 11, y0 + 7, 14, x1, 1) + onX(y1 - 7, 11, y1 - 3, 14, x1, 1) + onX(y0 + 9, 8, y1 - 9, 13, x1, 1), "");
    ln(g, poly(fillet([P(x0 + 38, y1, 20), P(x0 + 38, y1, 30), P(x0 + 46, y1, 30), P(x0 + 54, y1, 20)], [1.5, 1.5, 2, 2], 3)), "");
    ln(g, open([P(x0 + 36, y1, 7), P(x0 + 36, y1, 31)]) + seg(P(x0 + 38, y1, 17), P(x0 + 41, y1, 17)) + onY(x0 + 5, 14, x0 + 31, 28, y1, 2));
    // a parcel with its tape, the van's badge
    ln(g, onY(x0 + 13, 16, x0 + 23, 26, y1, 1) + seg(P(x0 + 18, y1, 26), P(x0 + 18, y1, 22)));
    for (const x of [x0 + 12, x1 - 12]) { ln(g, poly(wheel(x, y1 + 0.4, 5.6, 5.6)), "sil"); ln(g, poly(wheel(x, y1 + 0.4, 5.6, 2.6))); } }
  // a post box at the kerb
  turned(g, 65, 52, [[3.4, 2], [3.4, 3.4], [2.8, 3.6], [2.8, 17], [3.5, 17.6], [3.5, 19], [1.6, 21.6]]);
  const o0 = P(0, 0, 0);

  const B = register(stage, (_dt, now) => {
    draw(tval(tx, now), parcels.map((p) => tval(p.t, now)));
    const v = P(tval(vx, now) * 18 + 2, 0, 0);
    van.setAttribute("transform", `translate(${(v[0] - o0[0]).toFixed(2)} ${(v[1] - o0[1]).toFixed(2)})`);
    return !tdone(tx, now) || !tdone(vx, now) || parcels.some((p) => !tdone(p.t, now));
  });
  bag.add(B.unregister);

  const mids = DOOR.map((x) => P(x, HY + 8, 14));
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return Math.abs(mids[best][0] - sx) < 34 && Math.abs(mids[best][1] - sy) < 75 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), at = a < 0 ? 2 : a;
    act = a;
    tset(tx, DOOR[at], now, 0); tset(vx, a < 0 ? 1 : a, now, 90);
    parcels.forEach((p, k) => {
      const down = a < 0 ? k < 2 : k <= a;
      tset(p.t, down ? 1 : 0, now, Math.abs(k - at) * 60);
      p.b.sil.classList.toggle("hi", k === (a < 0 ? 1 : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " stops" : " stop");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hop = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "postalvan",
  means: "The last mile: the trolley and van follow to the door you point at, leaving a parcel on every step passed.",
  rules: [1, 2, 5, 6],
  range: [4, 14, 22],
  tour: [[160, 150], [290, 210], [245, 185], null],
  mount,
});
