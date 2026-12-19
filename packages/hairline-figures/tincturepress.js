/**
 * Tincture press: a round basket of herbs on a base plate, between two posts
 * and a crossbar; a screw through the crossbar carries the pressing plate and
 * a T-handle on top. The pointer, moved down the figure, turns the handle and
 * the plate presses the herbs down; the mound squashes under it. At rest the
 * plate sits part way down, bright. The slider is how far the press can go.
 *
 * The pattern: a continuous screw (a spring on one number), read from the
 * pointer's screen height against fixed bands, never the moving plate.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 40, CY = 30, RB = 18, BZ = 5, BT = 30, HERB = 13, BAR = 72, SCREW = 52, ARM = 22, REST = 0.3;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-2, -2, 0], [82, 62, 0], [82, -2, 0], [-2, 62, 0], [CX, CY, BT + HERB + 3 + SCREW + 2], [CX + ARM, CY + ARM, BT + HERB + SCREW]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, 80, 60, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const post = (x) => { const [r, i] = rings(x - 3, CY - 3, x + 3, CY + 3, 3, 1); put(solid(g), prism(P, front, r, i, BZ, BAR)); };
  post(10);
  put(solid(g), prism(P, front, disc(CX, CY, RB, 48), disc(CX, CY, RB - 2, 48), BZ, BT));
  const herbs = mk("path", { class: "nf" }, g);
  const plate = solid(g); plate.sil.classList.add("hi");
  const screwLo = solid(g);
  post(70);
  const [cr, ci] = rings(4, CY - 5, 76, CY + 5, 4, 1.2);
  put(solid(g), prism(P, front, cr, ci, BAR, BAR + 7));
  const screwHi = solid(g), handle = mk("path", { class: "sil" }, g), hub = solid(g);

  const sp = spring(REST * travel);
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const h = HERB * (1 - 0.62 * a), pz = BT + h, top = pz + 3 + SCREW, th = a * Math.PI * 3 + 0.5;
    const mound = [];
    for (const [r, f] of [[RB - 3, 0], [RB - 6, 0.6], [RB - 10, 0.9], [4, 1]]) mound.push(...ringAt(P, disc(CX + 1, CY - 1, r, 24), BT + h * f));
    herbs.setAttribute("d", poly(hull(mound)));
    put(plate, prism(P, front, disc(CX, CY, RB - 2, 48), disc(CX, CY, RB - 4, 48), pz, pz + 3));
    put(screwLo, prism(P, front, disc(CX, CY, 2.5, 16), disc(CX, CY, 1.6, 16), pz + 3, BAR));
    put(screwHi, prism(P, front, disc(CX, CY, 2.5, 16), disc(CX, CY, 1.6, 16), BAR + 7, top - 3));
    const ex = ARM * Math.cos(th), ey = ARM * Math.sin(th), bar = [];
    for (const s of [-1, 1]) for (const z of [top - 3, top - 0.6]) bar.push(...ringAt(P, disc(CX + s * ex, CY + s * ey, 1.8, 12), z));
    handle.setAttribute("d", poly(hull(bar)));
    put(hub, prism(P, front, disc(CX, CY, 4.5, 24), disc(CX, CY, 3, 24), top - 4, top + 1));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(CX, CY, BT + HERB + SCREW)[1], yLow = P(CX, CY, BT)[1], xMid = P(CX, CY, 0)[0], yFoot = P(80, 60, 0)[1];
  function at(p) {
    if (!p || Math.abs(p[0] - xMid) > 95 || p[1] < yTop - 25 || p[1] > yFoot + 10) return -1;
    return clamp((p[1] - yTop) / (yLow - yTop), 0, 1);
  }
  let cur = -1;
  function retarget() {
    sp.t = (cur < 0 ? REST : cur) * travel;
    read.textContent = cur < 0 ? "rest" : Math.round(cur * travel * 40) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { cur = at(p); retarget(); }, leave: () => { cur = -1; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { travel = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "tincturepress",
  means: "A tincture press: move down it and the screw handle turns, the plate pressing the herbs flat in the basket.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 100], [200, 150], [200, 175], null],
  mount,
});
