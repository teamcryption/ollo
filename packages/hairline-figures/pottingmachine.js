/**
 * Potting machine: a box body with a soil hopper flaring on its top, and a
 * conveyor running out of its front on two legs, carrying filled pots. The
 * pointer along the belt is how far the line has run: the pots ride out
 * toward it, one after another, and a new one leaves the mouth. At rest two
 * pots wait by the mouth and the hopper's rim is bright. The slider is the
 * gap between pots.
 *
 * The pattern: a continuous run on a spring; the hit is on the belt's fixed
 * top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.6, N = 5, BZ = 18, X1 = 72, REST = 24, MAXS = 66;
const off = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-34, -16, 0], [X1, 10, 0], [X1, -10, 0], [-34, 16, 0], [-14, 0, 62]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-34, -16, 0, 16, 5, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 40));
  const foot = rrect(-24, -9, -6, 9, 3, 6), top = rrect(-30, -15, 0, 15, 4, 6), inner = rrect(-28.8, -13.8, -1.2, 13.8, 2.8, 6);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 40).concat(ringAt(P, top, 56)))), crease: open(ringAt(P, run(inner, front), 56)) });
  mk("path", { class: "nf lo", d: poly([[0, -6, BZ + 1], [0, 6, BZ + 1], [0, 6, BZ + 13], [0, -6, BZ + 13]].map((p) => P(...p))) }, g);
  for (const y of [-6, 6]) put(solid(g), prism(P, front, off(circ(1.8, 12), 62, y), null, 0, BZ - 4));
  const [cr, ci] = rings(0, -9, X1, 9, 4, 1.2);
  put(solid(g), prism(P, front, cr, ci, BZ - 4, BZ));
  const pots = [];
  for (let i = N - 1; i >= 0; i--) pots[i] = solid(g);
  const lead = spring(REST);
  let last = "", over = false;

  function draw() {
    const key = lead.x.toFixed(2) + gap;
    if (key === last) return;
    last = key;
    pots.forEach((p, i) => {
      const x = lead.x - i * gap;
      if (x < 7) { put(p, { sil: "", crease: "" }); return; }
      const f = off(circ(4.2, 24), x, 0), t = off(circ(6.2, 24), x, 0), n = off(circ(5.2, 24), x, 0);
      put(p, { sil: poly(hull(ringAt(P, f, BZ).concat(ringAt(P, t, BZ + 11)))), crease: poly(ringAt(P, n, BZ + 9.5)) });
    });
  }

  const B = register(stage, (dt) => { const m = stepS(lead, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(x) {
    over = x !== null;
    lead.t = over ? clamp(x, REST, MAXS) : REST;
    hop.sil.classList.toggle("hi", !over);
    pots.forEach((p, i) => p.sil.classList.toggle("hi", over && i === 0));
    let n = 0; for (let i = 0; i < N; i++) if (lead.t - i * gap >= 7) n++;
    read.textContent = over ? n + " pots" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], BZ);
      retarget(x > -10 && x < X1 + 20 && Math.abs(y) < 30 ? x : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { gap = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pottingmachine",
  means: "A potting machine: the conveyor carries filled pots out of its mouth toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [14, 16, 20],
  tour: [[189, 175], [263, 212], [299, 230], null],
  mount,
});
