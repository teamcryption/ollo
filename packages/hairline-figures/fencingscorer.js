/**
 * Fencing scorer: a scoring box with a touch lamp under a dome at each end,
 * a column of score dots per fencer between them and two reel sockets on its
 * front. The pointer picks a side by where it stands over the box: that
 * side's lamp lights, its dome lifting a little bright, and a touch is
 * scored in its dots. At rest the left lamp glows, half raised. The slider
 * is the lamp's lift.
 *
 * The pattern: one of two (riffle), the hit on the box's top plane, which
 * never moves.
 */
const {
  Cam, circ, facing, fit, flatDot, hull, open, place, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const BX = 84, BY = 40, ZT = 22, LX = [18, 66], LY = 20, DR = 11, CZ = 3, MAXS = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [LX[0], LY, ZT + CZ + DR + 10], [LX[1], LY, ZT + CZ + DR + 10]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = solid(g), [br, bi] = rings(0, 0, BX, BY, 7, 2);
  put(box, prism(P, front, br, bi, 0, ZT));
  const sock = [22, 62].map((x) => poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x + 3.2 * Math.cos(a), BY, 10 + 3.2 * Math.sin(a)); })));
  mk("path", { class: "nf lo", d: sock.join("") }, box.g);
  const score = [3, 2], dots = [[], []];
  [36, 48].forEach((x, k) => { for (let j = 0; j < MAXS; j++) { const d = flatDot(g, C, 1.7, "dot off"); place(d, P(x, 8 + j * 6, ZT)); dots[k].push(d); } });

  const lamps = LX.map((x, k) => {
    const grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, LY, DR + 1.5), disc(x, LY, DR), ZT, ZT + CZ));
    return { k, x, dome: mk("path", { class: "sil" }, grp), rim: mk("path", { class: "nf lo" }, grp), z: tween(0), last: NaN };
  });
  function draw(l, z) {
    if (z === l.last) return;
    l.last = z;
    const base = ZT + CZ + z, pts = [];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(l.x, LY, DR * Math.cos(t), 28), base + DR * Math.sin(t))); }
    l.dome.setAttribute("d", poly(hull(pts)));
    l.rim.setAttribute("d", open(ringAt(P, run(disc(l.x, LY, DR - 0.8), front), base + 1.2)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of lamps) { draw(l, tval(l.z, now)); if (!tdone(l.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function showScore() { dots.forEach((col, k) => col.forEach((d, j) => d.setAttribute("class", j < score[k] ? "dot m" : "dot off"))); }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT);
    if (x < -8 || x > BX + 8 || y < -8 || y > BY + 8) return -1;
    return x < BX / 2 ? 0 : 1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    if (a >= 0) score[a] = (score[a] % MAXS) + 1;
    lamps.forEach((l, k) => {
      tset(l.z, a < 0 ? (k === 0 ? 4 * lift : 0) : k === a ? 8 * lift : 0, now, 0);
      l.dome.classList.toggle("hi", k === (a < 0 ? 0 : a));
    });
    showScore();
    read.textContent = a < 0 ? "rest" : (a ? "R " : "L ") + score[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; const a = act; act = -2; if (a >= 0) score[a] -= 1; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "fencingscorer",
  means: "A fencing scoring box: the touch lamp on the pointer's side lights, its dome lifting, and a touch is scored in that side's dots.",
  rules: [1, 4, 5, 8],
  range: [0.4, 1, 1.5],
  tour: [[246, 143], [154, 97], [246, 143], null],
  mount,
});
