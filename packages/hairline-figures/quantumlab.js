/**
 * Quantum lab: a dilution-refrigerator chandelier hanging from a gantry, a
 * top plate and five round stages, each smaller than the last, joined by
 * rods, with the mixing chamber can at the foot. The pointer picks a stage
 * by its height: that stage and every stage under it drop further apart,
 * staggered from it, colder toward the bottom. At rest the coldest stage
 * hangs a little low, bright. The slider is the stagger.
 *
 * The pattern: a vertical stack; the pick is the stage whose resting middle
 * is nearest the pointer's y on screen.
 */
const {
  Cam, fit, facing, prism, proj, rrect, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, R = [22, 19, 16, 13, 10], TEMP = ["4000", "800", "100", "50", "10"];
const TOPZ = 108, G0 = 12, G1 = 19, FAV = 4, PX = 36;
const restZ = (i) => TOPZ - 12 - i * G0;
const tgt = (i, a) => restZ(i) - (a < 0 ? (i === FAV ? 5 : 0) : Math.max(0, i - a + 1) * (G1 - G0));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-PX - 4, -24, -4], [PX + 4, 24, -4], [PX + 4, -24, -4], [-PX - 4, 24, -4], [-PX - 4, 0, TOPZ + 10], [PX + 4, 0, TOPZ + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (r) => [rrect(-r, -r, r, r, r, 14), rrect(-r + 1.2, -r + 1.2, r - 1.2, r - 1.2, r - 1.2, 14)];

  const [br, bi] = rings(-PX - 4, -24, PX + 4, 24, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  const post = (x) => { const [r, i] = rings(x - 3, -3, x + 3, 3, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 0, TOPZ + 4)); };
  post(-PX);

  // bottom up: can, then each stage with the rods that rise from it to the stage above
  const can = solid(g), canR = disc(5);
  const stages = R.map((r, i) => ({ i, el: solid(g), ring: disc(r), z: tween(tgt(i, -1)), rods: null }));
  for (let i = N - 1; i >= 0; i--) { g.appendChild(stages[i].el.g); stages[i].rods = mk("path", { class: "lo nf" }, g); }
  const top = solid(g), [tr, ti] = disc(25);
  put(top, prism(P, front, tr, ti, TOPZ - 6, TOPZ));
  g.appendChild(top.g);
  post(PX);
  const [gr, gi] = rings(-PX - 4, -3.5, PX + 4, 3.5, 1.6, 0.7);
  put(solid(g), prism(P, front, gr, gi, TOPZ + 4, TOPZ + 10));

  const ANG = [0.6, 2.7, 4.8];
  let last = "";
  function draw(zs) {
    const key = zs.map((z) => z.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const zb = zs[N - 1];
    put(can, prism(P, front, canR[0], canR[1], zb - 8, zb));
    stages.forEach((s, i) => {
      put(s.el, prism(P, front, s.ring[0], s.ring[1], zs[i], zs[i] + 3));
      const upper = i === 0 ? TOPZ - 6 : zs[i - 1], rr = R[i] - 3;
      s.rods.setAttribute("d", ANG.map((a) => seg(P(rr * Math.cos(a), rr * Math.sin(a), zs[i] + 3), P(rr * Math.cos(a), rr * Math.sin(a), upper))).join(""));
    });
  }
  const B = register(stage, (_dt, now) => {
    draw(stages.map((s) => tval(s.z, now)));
    return stages.some((s) => !tdone(s.z, now));
  });
  bag.add(B.unregister);

  const mids = R.map((r, i) => [P(0, 0, restZ(i) + 1.5), r * 1.72 + 12]);
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach(([m], i) => { const d = Math.abs(m[1] - sy); if (d < bd) { bd = d; best = i; } });
    return bd < 14 && Math.abs(mids[best][0][0] - sx) < mids[best][1] ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    stages.forEach((s, i) => {
      tset(s.z, tgt(i, a), now, from < 0 ? 0 : Math.abs(i - from) * stag);
      s.el.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : TEMP[a] + " mK";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "quantumlab",
  means: "A quantum cryostat chandelier on its gantry: the stage under the pointer and all below it drop apart, colder toward the foot.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 99], [200, 134], [200, 171], null],
  mount,
});
