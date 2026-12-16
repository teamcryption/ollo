/**
 * Kundt's tube: a long glass tube on a board, a sounding driver capping its
 * far end and a plunger rod out of its near end, with a line of fine powder
 * along its floor. The pointer is how far the standing wave has reached:
 * powder heaps rise at every node from the driver up to it, staggered from
 * the node under the pointer, which is bright. At rest the heaps have formed
 * half way. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the tube's axis.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, facing, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, ZC = 24, R = 10, ZF = ZC - R + 1.2, N = 9, SP = 12, X0 = 12;
const REST = [3, 4.2, 3.4, 1.1, 0.6, 0.5, 0.6, 0.5, 0.5], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-24, -11, 0], [L + 20, 11, 0], [-24, 11, 0], [L + 20, -11, 0], [-22, 0, ZC + 14], [L, 0, ZC + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const circX = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });

  // the board
  const [br, bi] = rings(-24, -11, L + 20, 11, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  // the driver: a round can at the far end, its cone facing the tube
  mk("path", { class: "sil", d: poly(hull(circX(-22, 13).concat(circX(-3, 13)))) }, g);
  mk("path", { class: "nf lo", d: poly(circX(-3, 9)) + poly(circX(-3, 3.5)) }, g);
  // two posts
  for (const x of [18, L - 18]) {
    const [pr, pi] = rings(x - 2.5, -3, x + 2.5, 3, 1.2, 0.5);
    put(solid(g), prism(P, front, pr, pi, 4, ZC - R + 0.5));
  }
  // the powder line on the floor, then the heaps
  mk("path", { class: "nf lo", d: seg(P(1, 3, ZF), P(L - 1, 3, ZF)) }, g);
  const heaps = Array.from({ length: N }, (_, i) => ({ x: X0 + i * SP, el: mk("path", {}, g), h: tween(REST[i]), last: NaN }));
  function drawHeap(hp, h) {
    if (h === hp.last) return;
    hp.last = h;
    const pts = [];
    for (const y of [-5, 5]) for (let k = 0; k <= 10; k++) { const t = k / 5 - 1; pts.push(P(hp.x + 4.8 * t, y, ZF + h * (1 - t * t))); }
    hp.el.setAttribute("d", poly(hull(pts)));
  }
  // the glass: outline only, a glint along its top, the open near end
  mk("path", { class: "nf sil", d: poly(hull(circX(0, R).concat(circX(L, R)))) }, g);
  mk("path", { class: "nf lo", d: seg(P(4, -2.5, ZC + R * 0.85), P(L - 6, -2.5, ZC + R * 0.85)) + poly(circX(L, R)) + poly(circX(L, R - 1.4)) }, g);
  // the plunger: a rod out of the near end and its knob
  mk("path", { class: "nf sil", d: seg(P(L - 10, 0, ZC), P(L + 14, 0, ZC)) }, g);
  mk("path", { class: "sil", d: poly(hull(circX(L + 13, 3.4, 16).concat(circX(L + 19, 3.4, 16)))) }, g);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    heaps.forEach((hp) => { drawHeap(hp, tval(hp.h, now)); if (!tdone(hp.h, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    if (x < -26 || x > L + 22 || Math.abs(y) > 26) return null;
    return clamp(x, 0, L);
  }

  let act = -2;
  function setReach(px) {
    const a = px === null ? -1 : clamp(Math.round((px - X0) / SP), 0, N - 1);
    read.textContent = px === null ? "rest" : Math.round(px) + " cm";
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    heaps.forEach((hp, i) => {
      const h = a < 0 ? REST[i] : i <= a ? clamp(8.6 - 0.9 * (a - i), 2.8, 8.6) : clamp(1.2 - 0.3 * (i - a), 0.5, 1);
      tset(hp.h, h, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      hp.el.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    B.wake();
  }
  setReach(null);
  bag.add(pointer(stage, { move: (p) => setReach(hit(p)), leave: () => setReach(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "kundt",
  means: "Kundt's tube: powder heaps rise at each node from the driver up to the pointer, and the node under it is bright.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[150, 132], [242, 176], [281, 195], null],
  mount,
});
