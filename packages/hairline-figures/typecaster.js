/**
 * Type caster: a compact casting machine on a long base, a round melting pot
 * with its pump plunger, a spout into the mould block, and a channel between
 * two rails running out from the mould. Cast sorts stand in the channel, each
 * with the nick on its side. The pointer picks a place along the channel:
 * sorts rise out of it up to that place, staggered out from the pointer, and
 * those past it sink back. At rest four sorts stand and a fifth is half cast,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the sorts' tops.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 96, Y1 = 36, ZB = 6, N = 11, SX = 48, STEP = 4, SW = 3.4, SY0 = 15.5, SY1 = 22.5, SH = 15, REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [15, 15, 42], [0, 0, 32]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the base, the melting pot with its plunger, the spout and the mould block
  box(0, 0, X1, Y1, 5, 1.6, 0, ZB);
  const pot = solid(g);
  put(pot, prism(P, front, rrect(4, 4, 27, 27, 11.5, 14), rrect(5.6, 5.6, 25.4, 25.4, 9.9, 14), ZB, 30));
  box(13, 13, 18, 18, 2.5, 0.7, 30, 42);
  box(9, 14, 22, 17, 1.4, 0.5, 42, 44.5);
  box(25, 13, 32, 18, 1.5, 0.6, 14, 18);
  const mould = box(31, 7, 46, 29, 2.5, 1.2, ZB, 24);
  mk("path", { class: "nf lo", d: seg(P(38.5, 29, ZB + 3), P(38.5, 29, 21)) + seg(P(46, 12, 18), P(46, 24, 18)) }, mould.g);
  box(35, 15, 41, 21, 1.5, 0.6, 24, 29);

  // the far rail, the sorts, the near rail
  box(46, SY0 - 3, X1 - 2, SY0 - 0.6, 1, 0.5, ZB, ZB + 4);
  const sorts = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), nick = mk("path", { class: "nf lo" }, s.g);
    const h0 = k < REST ? 1 : k === REST ? 0.55 : 0;
    sorts.push({ k, x: SX + k * STEP, s, nick, h: tween(h0), last: NaN });
  }
  box(46, SY1 + 0.6, X1 - 2, SY1 + 3, 1, 0.5, ZB, ZB + 4);

  function draw(o, h) {
    h = Math.round(h * 1000) / 1000;
    if (h === o.last) return;
    o.last = h;
    if (h < 0.03) { o.s.sil.setAttribute("d", ""); o.s.cr.setAttribute("d", ""); o.nick.setAttribute("d", ""); return; }
    const top = ZB + 0.5 + SH * h, [r, i] = rings(o.x, SY0, o.x + SW, SY1, 0.6, 0.5);
    put(o.s, prism(P, front, r, i, ZB + 0.5, top));
    o.nick.setAttribute("d", top > ZB + 6 ? seg(P(o.x + 0.6, SY1, ZB + 5), P(o.x + SW - 0.6, SY1, ZB + 5)) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const o of sorts) { draw(o, tval(o.h, now)); if (!tdone(o.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the plane through the standing sorts' tops, the nearest place along the channel
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZB + SH);
    if (x < 30 || x > X1 + 4 || y < 2 || y > Y1 + 4) return -1;
    return clamp(Math.floor((x - SX) / STEP), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const lit = a < 0 ? REST : a;
    sorts.forEach((o, k) => {
      const h = a < 0 ? (k < REST ? 1 : k === REST ? 0.55 : 0) : k <= a ? 1 : 0;
      tset(o.h, h, now, a < 0 ? 0 : Math.abs(k - a) * stag);
      o.s.sil.classList.toggle("hi", k === lit);
    });
    read.textContent = a < 0 ? "rest" : "sorts " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "typecaster",
  means: "A type caster: cast sorts rise in the channel out from the mould up to the pointer, staggered out from it.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[201, 159], [247, 182], [278, 197], null],
  mount,
});
