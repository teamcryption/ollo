/**
 * Annual report: a bound report lying open on a desk, a cover under two page
 * blocks and a spine between, ruled lines on the left page, and a pop-up bar
 * chart standing out of both pages. The pointer picks a bar by where it
 * stands along the report: it pops up tall, the bars beside it rise a
 * little, staggered from it. At rest the chart stands half popped, one bar
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, fit, facing, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 4, BX = [7, 17, 27, 49, 59, 69], BY = 30, BW = 7, BD = 8, REST = [9, 14, 7, 12, 20, 16], FAV = 4, TALL = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-18, -16, -28], [98, -16, -28], [98, 70, -28], [-18, 70, -28], [BX[0], BY, ZP + TALL + 2], [BX[5], BY, ZP + TALL + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the desk: four legs and a thick top
  for (const [x, y] of [[-12, -10], [90, -10], [-12, 64], [90, 64]]) box(g, x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.6, -28, -5);
  box(g, -18, -16, 98, 70, 6, 1.6, -5, 0);

  // the report: cover, two page blocks, spine and ruled lines
  box(g, -2, -2, 82, 56, 3, 1, 0, 1.4);
  box(g, 0, 0, 39.4, 54, 2, 0.8, 1.4, ZP);
  box(g, 40.6, 0, 80, 54, 2, 0.8, 1.4, ZP);
  const lines = [seg(P(40, 0, ZP), P(40, 54, ZP))];
  for (let r = 0; r < 4; r++) lines.push(seg(P(4, 42 + r * 2.8, ZP), P(r === 3 ? 22 : 35, 42 + r * 2.8, ZP)));
  for (let r = 0; r < 3; r++) lines.push(seg(P(45, 42 + r * 2.8, ZP), P(r === 2 ? 60 : 76, 42 + r * 2.8, ZP)));
  lines.push(seg(P(4, BY + BD + 1.5, ZP), P(35, BY + BD + 1.5, ZP)), seg(P(45, BY + BD + 1.5, ZP), P(76, BY + BD + 1.5, ZP)));
  mk("path", { class: "nf lo", d: lines.join("") }, g);

  const bars = BX.map((x, k) => ({ k, x, s: solid(g), z: tween(REST[k]), last: NaN }));
  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    const [o, i] = rings(b.x - BW / 2, BY, b.x + BW / 2, BY + BD, 1.2, 0.7);
    put(b.s, prism(P, front, o, i, ZP, ZP + h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bars) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bars.map((b) => P(b.x, BY + BD / 2, ZP));
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZP);
    if (x < -10 || x > 92 || y < -40 || y > 62) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bars.forEach((b, k) => {
      const z = a < 0 ? REST[k] : k === a ? TALL : REST[k] + Math.max(0, 14 - 6 * Math.abs(k - a));
      tset(b.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "pg " + (a < 3 ? 1 : 2) + "·" + ((a % 3) + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "financialreport",
  means: "An annual report open on a desk: the bar under the pointer pops up tall from the page, its neighbours rise a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[142, 112], [171, 127], [217, 150], null],
  mount,
});
