/**
 * Go board: a thick wooden board on four short legs, its top ruled nine by
 * nine with star points, a few stones already played. The pointer is a hand
 * over the board: a stone drops onto the free point nearest it and lands
 * bright, and the read-out counts the stones on the board. At rest the last
 * stone played is bright. The slider is how high the stone falls from.
 *
 * The pattern: a discrete choice (which point) on the 700ms tween; the hit is
 * on the board's top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, prism, proj, rings, seg, unproj, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 9, SP = 10.5, HB = 12, W = 50, RS = 4.8, DROP = 34;
const PLAYED = [[2, 2], [3, 2], [6, 3], [4, 5], [5, 6], [2, 6]];
const pt = (i) => (i - 4) * SP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-W, -W, -9], [W, W, -9], [W, -W, -9], [-W, W, -9], [-W, -W, HB + 3 + DROP * 1.4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  for (const [x, y] of [[-36, -36], [36, -36], [-36, 36], [36, 36]]) put(solid(g), prism(P, front, disc(x, y, 6, 24), disc(x, y, 5, 24), -9, 0));
  const [br, bi] = rings(-W, -W, W, W, 3, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, HB));
  let lines = "";
  for (let i = 0; i < N; i++) { lines += seg(P(pt(i), pt(0), HB), P(pt(i), pt(8), HB)) + seg(P(pt(0), pt(i), HB), P(pt(8), pt(i), HB)); }
  mk("path", { class: "nf lo", d: lines }, g);
  for (const [i, j] of [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]]) place(flatDot(g, C, 0.9, "dot off"), P(pt(i), pt(j), HB));
  const stone = (el, x, y, z) => put(el, prism(P, front, disc(x, y, RS), disc(x, y, RS - 1.1), z, z + 2.6));
  const played = [...PLAYED].sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([i, j]) => {
    const el = solid(g); stone(el, pt(i), pt(j), HB); return { i, j, el };
  });
  const last = played.find((s) => s.i === PLAYED[PLAYED.length - 1][0] && s.j === PLAYED[PLAYED.length - 1][1]);
  const taken = new Set(PLAYED.map(([i, j]) => i + "," + j));
  const drop = solid(g);
  const guide = mk("path", { class: "nf dash" }, g);
  drop.g.before(guide);
  drop.g.remove(); guide.remove();
  let tw = tween(1), cur = null, lastKey = "";

  function draw(now) {
    if (!cur) return;
    const f = tval(tw, now), key = cur.join(",") + f.toFixed(4);
    if (key === lastKey) return;
    lastKey = key;
    const [x, y] = [pt(cur[0]), pt(cur[1])], z = HB + (1 - f) * DROP * value;
    stone(drop, x, y, z);
    guide.setAttribute("d", z > HB + 3 ? open([P(x, y, HB), P(x, y, z)]) : "");
  }

  const B = register(stage, (dt, now) => { draw(now); return !tdone(tw, now); });
  bag.add(B.unregister);

  function choose(c) {
    const same = c && cur && c[0] === cur[0] && c[1] === cur[1];
    if (!same) {
      cur = c; lastKey = "";
      if (c) { g.append(guide, drop.g); tw = tween(0); tset(tw, 1, performance.now(), 0); }
      else { drop.g.remove(); guide.remove(); }
    }
    last.el.sil.classList.toggle("hi", !c);
    drop.sil.classList.toggle("hi", !!c);
    read.textContent = c ? `${played.length + 1} st` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HB);
      if (Math.abs(x) > W + 6 || Math.abs(y) > W + 6) return choose(null);
      let best = null, bd = Infinity;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        if (taken.has(i + "," + j)) continue;
        const d = Math.hypot(pt(i) - clamp(x, -44, 44), pt(j) - clamp(y, -44, 44));
        if (d < bd) { bd = d; best = [i, j]; }
      }
      choose(best);
    },
    leave: () => choose(null),
  }));
  bag.add(() => svg.replaceChildren());
  choose(null);
  return {
    set: (v) => { value = v; lastKey = ""; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "goban",
  means: "A Go board on short legs: a stone drops onto the free point nearest the pointer, and the read-out counts the stones.",
  rules: [1, 4, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[216, 204], [150, 190], [260, 170], null],
  mount,
});
