/**
 * Email campaign: an open envelope standing on a slab, its flap leaning back,
 * and a newsletter coming out of it, laid out with a masthead, a picture, two
 * columns and a button. Three small envelopes lie in front, ready to go. The
 * pointer's height is how far the letter comes out; the small envelopes lift
 * after it, nearest first. At rest the letter is part way out, its button
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value; the hit is a fixed screen scale.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 33, H = 40, YB = -14, YF = -5, LW = 27, LH = 46, REST = 11, MAX = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-40, -24, -5], [40, -24, -5], [40, 26, -5], [-40, 26, -5], [LW, YB + 4, LH + MAX + 2], [-LW, YB + 4, LH + MAX + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const face = (pts, y) => pts.map(([x, z]) => P(x, y, z));
  const box = (x0, z0, x1, z1, r) => fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 4);

  const [sr, si] = rings(-40, -24, 40, 26, 8, 1.6);
  put(solid(g), prism(P, front, sr, si, -5, 0));
  // the flap, thrown open behind, then the envelope's back
  const flapY = (z) => YB - (z - H) * 0.75;
  const flap = fillet([[-W, H - 1], [W, H - 1], [3, H + 27], [-3, H + 27]], [0, 0, 4, 4], 5);
  mk("path", { class: "sil", d: poly(flap.map(([x, z]) => P(x, flapY(z), z))) }, g);
  const back = box(-W, 0, W, H, 2.5);
  mk("path", { class: "sil", d: poly(hull(face(back, YB).concat(face(back, YB + 2)))) }, g);

  // the letter: drawn once at height 0 and slid up the screen
  const letter = mk("g", {}, g), ly = YB + 5, sheet = box(-LW, 0, LW, LH, 2.5);
  const sil = mk("path", { class: "sil", d: poly(hull(face(sheet, ly - 1.5).concat(face(sheet, ly)))) }, letter);
  const L = (x0, x1, z) => seg(P(x0, ly, z), P(x1, ly, z));
  mk("path", { class: "nf lo", d: open(face([[LW, 3], [LW, LH - 2], [LW - 2, LH], [-LW + 2, LH]], ly)) }, letter);
  mk("path", { class: "nf lo", d: L(-8, 8, 42) + poly(face(box(-22, 25, 22, 38, 1.5), ly)) + open(face([[-20, 27], [-9, 34], [-2, 29.5], [6, 35.5], [19, 27]], ly)) }, letter);
  mk("path", { class: "nf lo", d: L(-22, -3, 21) + L(3, 22, 21) + L(-22, -7, 18) + L(3, 17, 18) }, letter);
  const button = mk("path", { class: "nf hi", d: poly(face(box(-9, 9.5, 9, 15, 2.6), ly)) }, letter);

  // the pocket in front: its side, then its face with the notch and the folds
  mk("path", { class: "sil", d: poly(fillet([P(W, YB + 2, 1), P(W, YF, 1), P(W, YF, H), P(W, YB + 2, H)], [1, 1, 1, 1], 3)) }, g);
  const pocket = fillet([[-W, 0], [W, 0], [W, H], [0, 14], [-W, H]], [2.5, 2.5, 1.5, 5, 1.5], 5);
  mk("path", { class: "sil", d: poly(face(pocket, YF)) }, g);
  mk("path", { class: "nf lo", d: seg(P(-W + 2, YF, 2), P(-5.5, YF, 17)) + seg(P(W - 2, YF, 2), P(5.5, YF, 17)) }, g);

  // three small envelopes, flat on the slab
  const minis = [-24, 0, 24].map((x) => {
    const s = solid(g), [r, i] = rings(x - 9.5, 7, x + 9.5, 20, 1.6, 0.8);
    put(s, prism(P, front, r, i, 0, 2));
    mk("path", { class: "nf lo", d: open([P(x - 8, 8.4, 2), P(x, 14.6, 2), P(x + 8, 8.4, 2)]) }, s.g);
    return s;
  });

  const lift = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const hops = minis.map(() => spring(0));
  let last = NaN, over = false;
  const up = (el, z) => { const a = P(0, 0, 0), b = P(0, 0, z); el.setAttribute("transform", `translate(0 ${(b[1] - a[1]).toFixed(2)})`); };
  const B = register(stage, (dt) => {
    let m = stepS(lift, dt);
    if (lift.x !== last) { last = lift.x; up(letter, 2 + lift.x); }
    hops.forEach((h, k) => {
      h.t = over ? 11 * clamp((lift.x - 5 - k * 6) / 8, 0, 1) : 0;
      if (stepS(h, dt)) m = true;
      up(minis[k].g, h.x);
    });
    return m;
  });
  bag.add(B.unregister);

  const top = P(0, ly, LH + MAX)[1], low = P(0, ly, 22)[1];
  function aim(p) {
    over = !!p && p[0] > 60 && p[0] < 340 && p[1] > 15 && p[1] < 310;
    lift.t = over ? MAX * clamp((low - p[1]) / (low - top), 0, 1) : REST;
    sil.classList.toggle("hi", over);
    button.setAttribute("class", over ? "nf lo" : "nf hi");
    read.textContent = over ? Math.round(lift.t) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift.k = 100 * v; lift.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "emailcampaign",
  means: "A newsletter in an open envelope: it rises to the pointer's height, and three small envelopes lift after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[218, 66], [160, 150], [225, 100], null],
  mount,
});
