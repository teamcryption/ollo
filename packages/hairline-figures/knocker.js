/**
 * Knocker: a door panel with a ring knocker hanging from a round boss, and
 * the strike stud under it. The pointer's height on the door lifts the ring
 * out on its hinge, on a spring; let go and it swings back to strike. At rest
 * the ring hangs a little off the stud, and the stud is bright. The slider is
 * how far the ring can lift.
 *
 * The pattern: a continuous aim (one spring); the hit is the door's rest box.
 */
const { Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const W = 64, D = 6, H = 96, PX = 32, PZ = 70, R = 11, TB = 1.8, HY = D + 3, SZ = PZ - 2 * R - 2, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [W, D, 0], [0, D, 0], [W, 0, H], [0, 0, H], [PX, HY + 2 * R + 6, PZ + 4], [PX - R, HY + 2 * R + 6, PZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const face = (x, y, z, r, n = 28) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push(P(x + r * Math.cos(a), y, z + r * Math.sin(a))); } return o; };
  // a round boss on the door's face, standing t out of it
  function boss(x, z, r, t) {
    const s = solid(g);
    put(s, { sil: poly(hull(face(x, D, z, r).concat(face(x, D + t, z, r)))), crease: poly(face(x, D + t, z, r - 1)) });
    return s;
  }

  // the door: one slab, a sunk panel below the knocker
  const [dr, di] = rings(0, 0, W, D, 2.5, 1);
  const door = solid(g);
  put(door, prism(P, front, dr, di, 0, H));
  const pan = [[8, 8], [56, 8], [56, 34], [8, 34]].map(([x, z]) => P(x, D, z));
  mk("path", { class: "nf lo", d: poly(pan) }, door.g);
  const stud = boss(PX, SZ, 3.6, 3);
  boss(PX, PZ, 6.5, 3);

  // the ring: a flat loop hung from the hinge, turned out about x by th
  const ring = solid(g);
  ring.cr.remove();
  function loop(th, rr, rev) {
    const c = Math.cos(rad(th)), s = Math.sin(rad(th)), o = [];
    for (let i = 0; i < 44; i++) {
      const a = ((rev ? 44 - i : i) / 44) * Math.PI * 2, w = R + 1.5 + rr * Math.sin(a);
      o.push(P(PX + rr * Math.cos(a), HY + w * s, PZ - w * c));
    }
    return o;
  }
  let last = NaN;
  function draw(th) {
    if (th === last) return;
    last = th;
    ring.sil.setAttribute("d", poly(loop(th, R + TB, false)) + poly(loop(th, R - TB, true)));
  }

  const th = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  // the hit: the door's rest box on screen; height picks the lift
  const box = [[0, 0, 0], [W, D, 0], [0, D, 0], [W, 0, H], [0, 0, H], [W, D, H]].map((p) => P(...p));
  const bx0 = Math.min(...box.map((p) => p[0])), bx1 = Math.max(...box.map((p) => p[0]));
  const by0 = Math.min(...box.map((p) => p[1])), by1 = Math.max(...box.map((p) => p[1]));
  const yb = P(PX, D, SZ - 8)[1], yt = P(PX, D, PZ + 16)[1];

  let act = null;
  function setActive(t) {
    if (t === act) return;
    act = t;
    th.t = t === null ? REST : t;
    stud.sil.classList.toggle("hi", t === null);
    ring.sil.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(t) + "°";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < bx0 || sx > bx1 || sy < by0 || sy > by1) return setActive(null);
      setActive(Math.round(clamp((yb - sy) / (yb - yt), 0, 1) * max));
    },
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "knocker",
  means: "A ring door knocker: the pointer's height on the door lifts the ring out on its hinge; leave and it swings back to strike.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 95],
  tour: [[204, 200], [204, 140], [204, 94], null],
  mount,
});
