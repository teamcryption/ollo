/**
 * Amphitheatre: seven stepped rows in a half circle round an orchestra, three
 * aisles up through them, and a low stage with columns in front. The pointer
 * picks a row by where its top stands at rest: the rows rise in turn up to that one,
 * spreading out from it, and those beyond stay level with it. At rest five rows
 * are up, the fifth's edge bright. The slider is the stagger.
 *
 * The pattern: rings picked by radius, raised as a staircase.
 */
const {
  Cam, circ, fit, facing, open, poly, prism, proj, rad, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, R0 = 27, DR = 7.6, RISE = 7, LOW = 2.5, FAV = 4, A0 = 135, A1 = 315, AISLES = [172, 225, 278];
const Q = Math.SQRT1_2, R1 = R0 + N * DR;
// a ring given across (u) and towards (v) the viewer, turned onto the ground
const turn = (ring) => ring.map((q) => ({ u: (q.u + q.v) * Q, v: (q.v - q.u) * Q, nu: (q.nu + q.nv) * Q, nv: (q.nv - q.nu) * Q }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  const X = (u, v, z) => [(u + v) * Q, (v - u) * Q, z];
  fit(C, [X(-R1 - 3, 0, 0), X(R1 + 3, 0, 0), X(0, -R1, N * RISE + LOW), X(0, 46, -4)], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const slab = (u0, v0, u1, v1, r, b, z0, z1) => put(solid(g), prism(P, front, turn(rrect(u0, v0, u1, v1, r, 10)), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 10)), z0, z1));
  const arc = (r, z, a0 = A0, a1 = A1, n = 56) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / n); return P(r * Math.cos(a), r * Math.sin(a), z); });
  // the ground: a half round behind, a straight front
  const ground = [...arc(R1 + 3, 0), P(...X(R1 + 3, 10, 0)), P(...X(46, 46, 0)), P(...X(-46, 46, 0)), P(...X(-R1 - 3, 10, 0))];
  const low = [P(...X(-R1 - 3, 0, -4)), P(...X(-R1 - 3, 10, -4)), P(...X(-46, 46, -4)), P(...X(46, 46, -4)), P(...X(R1 + 3, 10, -4)), P(...X(R1 + 3, 0, -4))];
  mk("path", { d: poly([...arc(R1 + 3, 0), ...low.reverse()]), class: "sil" }, g);
  mk("path", { d: open(ground.slice(56)), class: "nf lo" }, g);

  // rows, outermost first: each nearer one stands in front of the last
  const rows = [];
  for (let k = N - 1; k >= 0; k--) {
    const body = mk("path", { class: "sil" }, g), ends = mk("path", { class: "nf" }, g), aisle = mk("path", { class: "nf lo" }, g), lip = mk("path", { class: "nf" }, g);
    rows[k] = { k, r: R0 + k * DR, body, ends, aisle, lip, h: tween(0), last: NaN };
  }
  put(solid(g), prism(P, front, circ(R0 - 4, 72), circ(R0 - 6, 72), 0, 1.2));
  // the stage, and two pairs of columns carrying a beam at its ends
  slab(-40, 24, 40, 42, 1.5, 1.6, 0, 6);
  for (const s of [-1, 1]) {
    const x0 = s * 35, x1 = s * 23;
    for (const u of [x0, x1]) { slab(u - 2.8, 30.2, u + 2.8, 35.8, 0.8, 0.8, 6, 7.6); slab(u - 1.8, 31.2, u + 1.8, 34.8, 1.8, 0.8, 7.6, 25); }
    slab(Math.min(x0, x1) - 4, 29.8, Math.max(x0, x1) + 4, 36.2, 0.8, 1, 25, 29);
  }

  function draw(o, h, below) {
    const key = h * 1000 + below;
    if (key === o.last) return;
    o.last = key;
    const r = o.r, q = r + DR, top = arc(q, h), foot = arc(r, 0).reverse(), edge = arc(r, h), n = top.length - 1;
    o.body.setAttribute("d", poly([...top, arc(q, 0)[n], ...foot, arc(q, 0)[0]]));
    o.lip.setAttribute("d", open(edge));
    o.ends.setAttribute("d", seg(edge[0], foot[n]) + seg(edge[n], foot[0]) + seg(edge[0], top[0]) + seg(edge[n], top[n]));
    let d = "";
    for (const a of AISLES) for (const w of [-2.6, 2.6]) {
      const t = rad(a) + w / r, t2 = rad(a) + w / q, e = P(r * Math.cos(t), r * Math.sin(t), h);
      d += seg(P(r * Math.cos(t), r * Math.sin(t), below), e) + seg(e, P(q * Math.cos(t2), q * Math.sin(t2), h));
    }
    o.aisle.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false, below = 0;
    for (const o of rows) { const h = tval(o.h, now); draw(o, h, below); below = h; if (!tdone(o.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the row whose top, as it stands at rest, has the pointer nearest its middle
  const hit = ([sx, sy]) => {
    let best = -1, bd = 32;
    rows.forEach((o) => {
      const d = Math.abs(Math.hypot(...unproj(C, sx, sy, LOW + RISE * Math.min(o.k, FAV))) - o.r - DR / 2);
      if (d < bd) { bd = d; best = o.k; }
    });
    return best;
  };
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), up = a < 0 ? FAV : a, from = act === -2 ? -1 : up;
    act = a;
    rows.forEach((o) => {
      tset(o.h, LOW + RISE * Math.min(o.k, up), now, from < 0 ? 0 : Math.abs(o.k - from) * stag);
      o.lip.classList.toggle("hi", o.k === up);
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " rows" : " row");
    B.wake();
  }
  rows.forEach((o) => { o.h = tween(LOW + RISE * Math.min(o.k, FAV)); });
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "amphitheatre",
  means: "An amphitheatre round a stage: point at a row and the seating rises in turn up to it, spreading out from there.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 80],
  tour: [[200, 198], [200, 104], [110, 160], null],
  mount,
});
