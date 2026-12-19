/**
 * Tail lift: a box truck seen from behind, cab, chassis, cargo box and wheels,
 * with a lifting platform on two arms at its tail. The pointer's place along
 * the truck sets the platform's height: toward the tail it lowers to the
 * ground on a spring. At rest the platform hangs part-way down, bright.
 */
const {
  Cam, clamp, fit, facing, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 72, W = 40, DECK = 22, TOP = 70, REST = 13, PL = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-30, 0, 0], [BX + PL + 2, W, 0], [BX + PL + 2, 0, 0], [-30, W, 0], [0, 0, TOP], [BX, 0, TOP], [-30, W, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the cab, the chassis and the cargo box, far to near
  const [cr, ci] = rings(-30, 2, -3, W - 2, 6, 1.6);
  put(solid(g), prism(P, front, cr, ci, 10, 50));
  mk("path", { class: "nf lo", d: poly([[-3, 6, 36], [-3, 18, 36], [-3, 18, 46], [-3, 6, 46]].map((p) => P(...p))) }, g);
  const [hr, hi] = rings(-30, 6, BX + 2, W - 6, 2, 0.8);
  put(solid(g), prism(P, front, hr, hi, 12, DECK));
  const [br, bi] = rings(0, 0, BX, W, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, DECK, TOP));
  // rear doors: the seam and the hinge line on the tail
  mk("path", { class: "nf lo", d: seg(P(BX, W / 2, DECK + 3), P(BX, W / 2, TOP - 3)) }, g);
  // wheels on the near side
  for (const wx of [-16, 18, 36]) {
    const c = [], h = [];
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      c.push(P(wx + 8 * Math.cos(a), W + 0.5, 9 + 8 * Math.sin(a)));
      h.push(P(wx + 3 * Math.cos(a), W + 0.6, 9 + 3 * Math.sin(a)));
    }
    mk("path", { d: poly(c) }, g);
    mk("path", { class: "nf lo", d: poly(h) }, g);
  }
  // the lift: arms from under the chassis, then the platform
  const arms = mk("path", { class: "nf" }, g);
  const plate = solid(g);
  const [pr, pi] = rings(BX + 2, 1, BX + PL, W - 1, 2.5, 1);

  const hs = spring(REST);
  let last = NaN;
  function draw() {
    const h = Math.round(hs.x * 10) / 10;
    if (h === last) return;
    last = h;
    let d = "";
    for (const y of [4, W - 4]) d += seg(P(BX - 4, y, 13), P(BX + 6, y, h + 1)) + seg(P(BX + 1, y, 13), P(BX + 1, y, h + 1));
    arms.setAttribute("d", d);
    put(plate, prism(P, front, pr, pi, h, h + 2.4));
  }
  const B = register(stage, (dt) => { const m = stepS(hs, dt); draw(); return m; });
  bag.add(B.unregister);

  const sx0 = P(-30, W, 0)[0], sx1 = P(BX + PL, 0, 0)[0], sy0 = P(0, 0, TOP)[1] - 10, sy1 = P(BX + PL, W, 0)[1] + 10;
  let on = null;
  function move([sx, sy]) {
    if (sx < sx0 - 10 || sx > sx1 + 10 || sy < sy0 || sy > sy1) return leave();
    const t = clamp((sx - sx0) / (sx1 - sx0), 0, 1);
    hs.t = lerp(DECK, 0, t * reach / 100);
    if (on !== true) { on = true; plate.sil.classList.add("hi"); }
    read.textContent = Math.round((hs.t / DECK) * 110) + " cm";
    B.wake();
  }
  function leave() {
    hs.t = REST;
    if (on !== false) { on = false; plate.sil.classList.add("hi"); }
    read.textContent = "rest";
    B.wake();
  }
  leave();
  draw();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "taillift",
  means: "A box truck with a tail lift: the pointer along the truck lowers the rear platform on its arms, down to the ground at the tail.",
  rules: [1, 3, 5, 8],
  range: [20, 100, 100],
  tour: [[130, 190], [230, 215], [290, 240], null],
  mount,
});
