/**
 * Sheng: one mouth organ, a round wind chest with a spout at the front and
 * thirteen bamboo pipes of different heights standing in a horseshoe round
 * its back, tallest in two wings. The pointer picks a pipe by where it
 * stands: it rises, and the pipes beside it rise less, staggered from it.
 * At rest one pipe in the middle is raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the pipe
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 13, RB = 20, RP = 15, ZT = 16, HT = [34, 46, 58, 66, 52, 44, 40, 44, 52, 66, 58, 46, 34];
const LIFT = [24, 14, 6], FAV = 6;
const disc = (r, x, y) => circ(r, 22).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [34, 0, 4], [-RP, -RP, ZT + 66 + 26], [RB, -RB, 0], [-RB, RB, 0]], 200, 140);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the chest, then the pipes from far to near, then the spout in front
  put(solid(g), prism(P, front, disc(RB, 0, 0), disc(RB - 2, 0, 0), 2, ZT));
  put(solid(g), prism(P, front, disc(RB - 3, 0, 0), disc(RB - 4.4, 0, 0), 0, 2));
  const pipes = HT.map((h, k) => {
    const t = Math.PI * (0.75 + (k / (N - 1)) * 1.0), x = RP * Math.cos(t), y = RP * Math.sin(t);
    return { k, h, x, y, el: null, z: tween(k === FAV ? 8 : 0), last: "" };
  });
  pipes.slice().sort((a, b) => a.x + a.y - (b.x + b.y)).forEach((p) => { p.el = solid(g); });
  { const [o, i] = rings(RB - 3, -3.2, 34, 3.2, 2.4, 0.9); put(solid(g), prism(P, front, o, i, 4, 10)); }

  function draw(p, z) {
    const key = z.toFixed(2);
    if (key === p.last) return false;
    p.last = key;
    put(p.el, prism(P, front, disc(2.6, p.x, p.y), disc(1.8, p.x, p.y), ZT, ZT + p.h + z));
    return true;
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pipes) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The pipe whose resting middle is nearest the pointer's x on screen; -1 off the organ. */
  const mids = pipes.map((p) => P(p.x, p.y, ZT + p.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    const top = P(pipes[best].x, pipes[best].y, ZT + pipes[best].h + 6)[1], foot = P(0, RB, 0)[1];
    return bd < 8 && sy > top && sy < foot ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let up = 0;
    pipes.forEach((p, k) => {
      const d = Math.abs(k - a), z = a < 0 ? (k === FAV ? 8 : 0) : LIFT[d] ?? 0;
      if (a >= 0 && z > 0) up++;
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : up + " up";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sheng",
  means: "A mouth organ of thirteen pipes: the pipe under the pointer rises, and the ones beside it rise less, in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[158, 169], [200, 150], [242, 169], null],
  mount,
});
