/**
 * Tide signal: a harbour mast on a stone plinth with a yard across its top
 * and three black balls on halyards, one at each yardarm and one on the mast.
 * The balls are hoisted as the water deepens: the pointer's height beside the
 * mast is the depth, and the balls go up one after another, staggered from
 * the one that is moving. At rest they hang at uneven heights, the mast ball
 * bright. The slider is the stagger.
 *
 * The pattern: one of a few, staggered (riffle); the hit is a fixed band of
 * screen heights beside the mast, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MT = 150, YZ = 132, LOW = 34, HIGH = 122, RB = 7.5, DMAX = 6;
const BALLS = [[-34, 0], [0, 6], [34, 0]], REST = [0.62, 0.3, 0.12], FAV = 1;

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-18, -18, 0], [18, 18, 0], [18, -18, 0], [-18, 18, 0], [0, 0, MT + 4], [-44, 0, YZ], [44, 0, YZ]], 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-18, -18, 18, 18, 6, 1.5);
  put(solid(g), prism(P, front, pr, pi, 0, 12));
  const [mr, mi] = rings(-2.4, -2.4, 2.4, 2.4, 1.6, 0.6);
  put(solid(g), prism(P, front, mr, mi, 12, MT));
  const [kr, ki] = rings(-4, -4, 4, 4, 2.5, 0.8);
  put(solid(g), prism(P, front, kr, ki, MT, MT + 3));
  const [yr, yi] = rings(-44, -1.6, 44, 1.6, 1.2, 0.5);
  put(solid(g), prism(P, front, yr, yi, YZ, YZ + 3));
  const V = [Math.SQRT1_2 * 0.866, Math.SQRT1_2 * 0.866];
  const balls = BALLS.map(([x, y], k) => {
    const grp = mk("g", {}, g);
    return { k, x, y, line: mk("path", { class: "lo" }, grp), sil: mk("path", { class: k === FAV ? "sil hi" : "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), h: tween(REST[k]), last: NaN };
  });

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    const z = LOW + (HIGH - LOW) * h, c = P(b.x, b.y, z), ring = [], eq = [];
    for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; ring.push([c[0] + RB * S * Math.cos(t), c[1] + RB * S * Math.sin(t)]); }
    for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI * 2; if (Math.cos(t) * V[0] + Math.sin(t) * V[1] > 0) eq.push(P(b.x + RB * 0.96 * Math.cos(t), b.y + RB * 0.96 * Math.sin(t), z - 1.5)); }
    b.sil.setAttribute("d", poly(ring));
    b.cr.setAttribute("d", eq.length > 1 ? "M" + eq.map((p) => p.map((n) => n.toFixed(2)).join(",")).join("L") : "");
    b.line.setAttribute("d", seg(P(b.x, b.y, YZ), P(b.x, b.y, z + RB)) + seg(P(b.x, b.y, z - RB), P(b.x * 0.3, b.y, 14)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    balls.forEach((b) => { draw(b, Math.round(tval(b.h, now) * 1000) / 1000); if (!tdone(b.h, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed band beside the mast, its screen height read as depth
  const xl = P(-50, 0, YZ)[0], xr = P(50, 0, YZ)[0], yLow = P(0, 0, LOW)[1], yHigh = P(0, 0, HIGH)[1];
  let cur = null;
  function setDepth(d) {
    if (d === cur) return;
    const now = performance.now(), prev = cur;
    cur = d;
    const a = d === null ? FAV : clamp(Math.floor(d / 2), 0, 2);
    balls.forEach((b, k) => {
      const h = d === null ? REST[k] : clamp(d / 2 - k, 0.04, 1);
      tset(b.h, h, now, prev === null && d === null ? 0 : Math.abs(k - a) * stag);
      b.sil.classList.toggle("hi", k === a);
    });
    read.textContent = d === null ? "rest" : `${d.toFixed(1)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xl - 10 || sx > xr + 10 || sy > yLow + 30 || sy < yHigh - 30) { setDepth(null); return; }
      setDepth(Math.round(clamp((yLow - sy) / (yLow - yHigh), 0, 1) * DMAX * 2) / 2);
    },
    leave: () => setDepth(null),
  }));
  bag.add(() => svg.replaceChildren());
  setDepth(null);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tidesignal",
  means: "A tide signal mast: its three balls hoist up the mast one after another as the water depth under the pointer rises.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 90],
  tour: [[172, 145], [172, 78], [159, 195], null],
  mount,
});
