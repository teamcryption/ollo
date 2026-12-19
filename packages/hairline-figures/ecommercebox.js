/**
 * Online store: an open laptop whose screen is a shop front, with a striped
 * awning and three glazed bays. Parcels come out of the bays onto the keys.
 * The pointer's place down the keyboard rolls the awning out and sends the
 * parcels: the bay under the pointer sends its parcel furthest. At rest one
 * parcel is well out, bright, and the awning is half rolled. The slider is
 * how much the neighbouring bays send with it.
 *
 * The pattern: a falloff from the pointer (terrain) over three springs; the
 * hit is on the keyboard's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 52, D = 66, H = 72, DECK = 5, LEAN = 0.12, N = 8;
const BAYS = [{ x: -31, w: 20, h: 15 }, { x: 0, w: 23, h: 20 }, { x: 31, w: 19, h: 12 }];
const REST = [0.3, 0.52, 0.12], AREST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let share = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-W, -8, H], [W, -8, H], [W, D, 0], [-W, D, 0], [W, -8, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", parent = g) => mk("path", { class: cls, d }, parent);
  // the lid leans back: a point on its glass
  const S = (x, z, o = 0) => P(x, -LEAN * (z - DECK) + o, z);
  const pane = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 5).map(([x, z]) => S(x, z)));

  // the base, its keyboard well and the pad at the front
  const [br, bi] = rings(-W, -4, W, D, 5, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, DECK));
  const flat = (x0, y0, x1, y1, r) => poly(fillet([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [r, r, r, r], 4).map(([x, y]) => P(x, y, DECK)));
  let keys = flat(-45, 7, 45, 41, 2) + flat(-15, 46, 15, 62, 2);
  for (let r = 1; r < 4; r++) keys += seg(P(-45, 7 + r * 8.5, DECK), P(45, 7 + r * 8.5, DECK));
  for (let r = 0; r < 4; r++) for (let x = -36 + (r % 2) * 4.5; x < 45; x += 9) if (r < 3 || Math.abs(x) > 19) keys += seg(P(x, 7 + r * 8.5, DECK), P(x, 15.5 + r * 8.5, DECK));
  line(keys);
  // the lid: its thickness behind, then the glass, then the shop on it
  const shell = fillet([[-W, DECK], [W, DECK], [W, H], [-W, H]], [2, 2, 5, 5], 5);
  mk("path", { class: "sil", d: poly(HL.hull(shell.map(([x, z]) => S(x, z, -3.5)).concat(shell.map(([x, z]) => S(x, z))))) }, g);
  line(poly(shell.map(([x, z]) => S(x, z))));
  line(pane(-47, 9, 47, H - 5, 2));
  for (const b of BAYS) line(pane(b.x - 13, 9, b.x + 13, 47, 2), "nf");
  line(BAYS.map((b) => seg(S(b.x - 13, 38), S(b.x + 13, 38))).join(""));

  const parcels = BAYS.map((b, k) => {
    const s = solid(g);
    return { ...b, s, tape: line("", "nf lo", s.g), p: spring(REST[k]), last: NaN };
  });
  const aw = mk("g", {}, g), cloth = line("", "sil", aw), stripes = line("", "nf lo", aw), hem = line("", "sil", aw), roller = line("", "sil", aw);
  const roll = spring(AREST);
  let rollLast = NaN;

  function drawParcel(o) {
    const t = clamp(o.p.x, 0, 1);
    if (t === o.last) return;
    o.last = t;
    const y1 = lerp(3, D - 3, t), y0 = Math.max(0.5, y1 - o.w), b = Math.min(1.1, (y1 - y0) / 3), z1 = DECK + o.h;
    const [r, i] = rings(o.x - o.w / 2, y0, o.x + o.w / 2, y1, Math.min(1.4, (y1 - y0) / 2.2), b);
    put(o.s, prism(P, front, r, i, DECK, z1));
    const c = 2.2;
    o.tape.setAttribute("d", [-c, c].map((dx) => open([P(o.x + dx, y0, z1), P(o.x + dx, y1, z1), P(o.x + dx, y1, z1 - 6)])).join(""));
  }
  function drawAwning(t) {
    if (t === rollLast) return;
    rollLast = t;
    const L = lerp(7, 34, t), ZT = H - 8, zb = ZT - 6 - L * 0.3, X = 49, w = (2 * X) / N;
    const top = (x) => S(x, ZT), low = (x) => P(x, L, zb);
    cloth.setAttribute("d", poly([top(-X), top(X), low(X), low(-X)]));
    let s = "";
    for (let i = 1; i < N; i++) s += seg(top(-X + i * w), low(-X + i * w));
    stripes.setAttribute("d", s);
    // the valance: one scallop to a stripe, hanging from the front edge
    const v = [low(-X)];
    for (let i = 0; i < N; i++) for (let j = 0; j <= 8; j++) v.push(P(-X + (i + j / 8) * w, L, zb - 4 - 3.5 * Math.sin((j / 8) * Math.PI)));
    v.push(low(X));
    hem.setAttribute("d", poly(v));
    const tube = (x) => circ(2.6, 16).map((q) => P(x, -LEAN * (ZT - DECK) + 2 + q.u, ZT + q.v));
    roller.setAttribute("d", poly(HL.hull(tube(-X - 1).concat(tube(X + 1)))));
  }

  const B = register(stage, (dt) => {
    let m = stepS(roll, dt);
    drawAwning(clamp(roll.x, 0, 1));
    for (const o of parcels) { if (stepS(o.p, dt)) m = true; drawParcel(o); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    let near = 1;
    if (over) {
      const t = clamp((over[1] - 6) / (D - 14), 0, 1);
      BAYS.forEach((b, k) => { if (Math.abs(b.x - over[0]) < Math.abs(BAYS[near].x - over[0])) near = k; });
      roll.t = t;
      parcels.forEach((o, k) => { o.p.t = t * (k === near ? 1 : Math.max(0.08, share * (1.3 - Math.abs(k - near) * 0.5))); });
      const n = Math.round(t * 24);
      read.textContent = n + (n === 1 ? " order" : " orders");
    } else {
      roll.t = AREST;
      parcels.forEach((o, k) => { o.p.t = REST[k]; });
      read.textContent = "rest";
    }
    parcels.forEach((o, k) => o.s.sil.classList.toggle("hi", k === near));
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = unproj(C, p[0], p[1], DECK); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { share = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "ecommercebox",
  means: "A laptop whose screen is a shop front: the awning rolls out to the pointer and parcels slide from the bays onto the keys.",
  rules: [1, 3, 5, 6],
  range: [0.1, 0.5, 0.75],
  tour: [[150, 200], [190, 230], [250, 220], null],
  mount,
});
