/**
 * Tantalus cup: a flared cup on a stem and foot, a hollow column standing in
 * its middle. The pointer's height over the cup is how full it is poured:
 * the water rises toward the brim on a spring, and once it passes the top of
 * the column the siphon takes it and the cup drains. At rest it is half full
 * and the column is bright. The slider is the column's height.
 *
 * The pattern: a continuous level (terrain's spring); the hit is a fixed
 * screen band over the cup, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 13, ZB = 12, RT = 25, ZT = 40, WALL = 1.4, BOT = 13.5, REST = 24;
const rAt = (z) => RF + ((z - ZB) / (ZT - ZB)) * (RT - RF) - WALL;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let col = value;
  const C = Cam(45, 0.5, 3.8);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, ZT], [-RT, RT, ZT], [-RT, -RT, ZT], [RT, RT, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(17, 48), circ(15.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(3.6, 24), null, 3, ZB + 1));
  const foot = circ(RF, 64), top = circ(RT, 64), lip = circ(RT - WALL, 64);
  const shell = poly(hull(ringAt(P, foot, ZB).concat(ringAt(P, top, ZT))));
  mk("path", { d: shell }, g);
  mk("path", { class: "lo", d: poly(ringAt(P, lip, ZT)) }, g);
  const water = mk("path", { class: "lo" }, g);
  const column = solid(g);
  // the near wall, painted over the water, then the rim and the outline again
  const wall = ringAt(P, run(lip, front), ZT).concat(ringAt(P, run(foot, front), ZB).reverse());
  mk("path", { class: "fo", d: poly(wall) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(lip, front), ZT)) + open(ringAt(P, run(top, front), ZT)) }, g);
  mk("path", { class: "nf sil", d: shell }, g);

  const lv = spring(REST);
  let last = NaN, lastCol = NaN;
  function draw() {
    if (lv.x === last && col === lastCol) return;
    last = lv.x; lastCol = col;
    const z = clamp(lv.x, BOT, col - 0.6);
    water.setAttribute("d", poly(ringAt(P, circ(rAt(z), 48), z)));
    put(column, prism(P, front, circ(3.4, 24), circ(2.4, 24), z, col));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, ZT)[1], yBot = P(0, 0, ZB)[1], cx = P(0, 0, ZT)[0];
  let mode = null;
  function setTarget(p) {
    let t = null;
    if (p && Math.abs(p[0] - cx) < RT * 4 && p[1] > yTop - 70 && p[1] < yBot + 50) t = clamp((yBot + 20 - p[1]) / (yBot + 20 - (yTop - 50)), 0, 1);
    let lvl = REST, m = "rest";
    if (t !== null) { lvl = BOT + t * (ZT - BOT); m = lvl > col ? "siphon" : "pour"; if (m === "siphon") lvl = BOT; }
    lv.t = lvl;
    if (m !== mode) { mode = m; water.setAttribute("class", m === "pour" ? "hi" : "lo"); column.sil.classList.toggle("hi", m !== "pour"); }
    let ml = 0;
    for (let z = BOT; z < lvl; z += 0.5) ml += Math.PI * rAt(z) ** 2 * 0.5;
    read.textContent = m === "rest" ? "rest" : m === "siphon" ? "0 ml" : Math.round(ml / 1000 * 8) + " ml";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { col = v; last = NaN; setTarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "tantaluscup",
  means: "A cup with a hollow column: water rises as the pointer climbs, and once it passes the column the siphon drains it all.",
  rules: [1, 3, 5, 8],
  range: [30, 34, 37],
  tour: [[200, 175], [200, 123], [200, 98], null],
  mount,
});
