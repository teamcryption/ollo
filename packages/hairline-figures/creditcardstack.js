/**
 * Card stack wallet: a stitched leather card sleeve standing on its edge,
 * a slot line per card on its top, and five cards fanning up out of the
 * slots, each with a chip. The pointer picks a card by its slot: it slides
 * up high, the others rise a little, staggered from it. At rest the cards
 * fan unevenly and one stands proud, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the cards' resting faces.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 34, YS = [4, 7.5, 11, 14.5, 18], DX = [-5, 3, -1, 5, 1], REST = [21, 17, 26, 11, 8], FAV = 2, LIFT = 40, W = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.25);
  fit(C, [[0, 0, 0], [60, 22, 0], [60, 0, 0], [0, 22, 0], [30 - W - 5, 4, TOP + LIFT], [30 + W + 5, 4, TOP + LIFT]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the sleeve: one rounded solid, stitching round its front face, a slot per card on top
  const [wr, wi] = rings(0, 0, 60, 22, 6, 1.4);
  const wal = solid(g);
  put(wal, prism(P, front, wr, wi, 0, TOP));
  mk("path", { class: "nf dash", d: open([P(4, 22, TOP - 3), P(4, 22, 3), P(56, 22, 3), P(56, 22, TOP - 3)]) }, wal.g);
  mk("path", { class: "nf lo", d: YS.map((y) => seg(P(5, y, TOP), P(55, y, TOP))).join("") }, wal.g);

  // a card: a thin plate in the x–z plane, only the part above the sleeve, with a chip on its near face
  const cards = YS.map((y, k) => {
    const grp = mk("g", {}, g);
    return { k, y, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN };
  });
  function draw(c, vis) {
    if (vis === c.last) return;
    c.last = vis;
    const x0 = 30 + DX[c.k] - W, x1 = 30 + DX[c.k] + W, tz = TOP + vis, r = Math.min(3, vis / 2.2);
    const out = (y) => fillet([[x0, TOP], [x1, TOP], [x1, tz], [x0, tz]], [0.01, 0.01, r, r], 3).map(([x, z]) => P(x, y, z));
    c.sil.setAttribute("d", poly(hull(out(c.y - 0.5).concat(out(c.y + 0.5)))));
    const yn = c.y + 0.5;
    const chip = tz - 13 > TOP + 1 ? poly(fillet([[x1 - 6, tz - 6], [x1 - 14, tz - 6], [x1 - 14, tz - 12], [x1 - 6, tz - 12]], [1, 1, 1, 1], 2).map(([x, z]) => P(x, yn, z))) : "";
    const band = tz - 16 > TOP + 1 ? seg(P(x0 + 4, yn, tz - 16), P(x1 - 18, yn, tz - 16)) : "";
    c.cr.setAttribute("d", chip + band);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cards.forEach((c) => { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP + 10);
    if (x < -2 || x > 62 || y < 0 || y > 22) return -1;
    let best = 0;
    YS.forEach((v, k) => { if (Math.abs(v - y) < Math.abs(YS[best] - y)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((c, k) => {
      const z = a < 0 ? REST[k] : k === a ? LIFT : clamp(REST[k] + 8 - 3 * Math.abs(k - a), REST[k], LIFT - 8);
      tset(c.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "card " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "creditcardstack",
  means: "A leather card sleeve with five cards: the card under the pointer slides up out of its slot, the others rise after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 146], [246, 136], [190, 170], null],
  mount,
});
