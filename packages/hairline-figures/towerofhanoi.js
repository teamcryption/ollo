/**
 * Tower of Hanoi: a wooden base with three pegs, three rings stacked on the
 * first peg and the smallest ring held above them. The pointer picks a peg by
 * where it stands: the top ring lifts off, travels over and drops onto the
 * peg nearest the pointer, and each new peg counts a move. At rest the small
 * ring floats half way up the first peg, bright. The slider is how high the
 * ring arcs over the pegs.
 *
 * The pattern: one of a few in a single row (riffle); the pick is the peg
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, lerp, poly, prism, proj, ringAt, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = [20, 62, 104], PY = 20, PH = 40, PR = 2.6, HR = 3.8, RH = 6, HC = 48;
const STACK = [17, 14, 11], SR = 8, HOVER = STACK.length * RH + 10;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let arc = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, -6], [124, 40, -6], [124, 0, -6], [0, 40, -6], [PX[0], PY, HC + 20], [PX[2], PY, HC + 20]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, 124, 40, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, -6, 0));

  const ringEl = (x, r, z) => {
    const s = solid(g), hole = mk("path", { class: "nf lo" }, s.g);
    const set = (xx, zz) => {
      put(s, prism(P, front, disc(xx, PY, r), disc(xx, PY, r - 1.6), zz, zz + RH));
      hole.setAttribute("d", poly(ringAt(P, disc(xx, PY, HR, 24), zz + RH)));
    };
    set(x, z);
    return { s, set };
  };
  const pegs = PX.map((x, k) => {
    const full = solid(g);
    put(full, prism(P, front, disc(x, PY, PR, 20), disc(x, PY, PR - 0.8, 20), 0, PH));
    const stack = k === 0 ? STACK.map((r, i) => ringEl(x, r, i * RH)) : [];
    const mid = solid(g), stub = solid(g);
    return { x, k, full, stack, mid, stub, top: stack.length * RH };
  });
  const mover = ringEl(PX[0], SR, HOVER);
  mover.s.sil.classList.add("hi");

  // the moving ring: from (fx, fz) to peg `to`, along lift, carry, drop as u runs 0 → 1
  let fx = PX[0], fz = HOVER, to = 0, land = HOVER, u = tween(1), last = "";
  function where(now) {
    const t = tval(u, now), tx = PX[to];
    if (Math.abs(fx - tx) < 0.01) return [tx, lerp(fz, land, t)];
    const hc = HC + arc;
    if (t < 0.3) return [fx, lerp(fz, hc, t / 0.3)];
    if (t < 0.7) return [lerp(fx, tx, (t - 0.3) / 0.4), hc];
    return [tx, lerp(hc, land, (t - 0.7) / 0.3)];
  }
  function draw(now) {
    const [x, z] = where(now), key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === last) return;
    last = key;
    mover.set(x, z);
    const on = pegs.findIndex((p) => Math.abs(p.x - x) < 0.5 && z < PH);
    for (const p of pegs) {
      g.appendChild(p.full.g);
      for (const r of p.stack) g.appendChild(r.s.g);
      const peg = (el, z0, z1) => { put(el, prism(P, front, disc(p.x, PY, PR, 20), disc(p.x, PY, PR - 0.8, 20), z0, Math.max(z0 + 0.01, z1))); g.appendChild(el.g); };
      if (p.k === on) { peg(p.mid, p.top, z); g.appendChild(mover.s.g); }
      else p.mid.g.remove();
      peg(p.stub, p.k === on ? z + RH : p.top, PH);
    }
    if (on < 0) g.appendChild(mover.s.g);
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(u, now); });
  bag.add(B.unregister);

  const mids = PX.map((x) => P(x, PY, PH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }

  let act = -2, moves = 0;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    [fx, fz] = where(now);
    const k = a < 0 ? 0 : a;
    if (a >= 0 && k !== to) moves++;
    if (a < 0) moves = 0;
    act = a; to = k;
    land = a < 0 ? HOVER : pegs[k].top;
    u = tween(0); tset(u, 1, now, 0);
    read.textContent = a < 0 ? "rest" : moves + (moves === 1 ? " move" : " moves");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { arc = v; }, destroy: bag.dispose };
}

hairline({
  name: "towerofhanoi",
  means: "Three pegs and a stack of rings: the top ring lifts, arcs over and drops onto the peg nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 6, 14],
  tour: [[139, 143], [200, 173], [261, 203], null],
  mount,
});
