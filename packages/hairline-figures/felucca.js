/**
 * Felucca: a Nile sailing boat. A long pointed hull with a raised bow and
 * stern, a short mast forward, and a long lateen yard slung across it, its
 * triangular sail running down to the stern. The pointer's place across the
 * boat swings the yard round the mast on a spring, and the sail swings with
 * it. At rest the yard is eased out a little, the sail bright. The slider is
 * the yard's widest swing.
 *
 * The pattern: one continuous angle (terrain's spring); the hit is the rest
 * pose's screen box, which never moves. Mast and sail swap paint order as the
 * sail passes in front of or behind the mast.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rad, open, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const VIEW = [0.61, 0.61, 0.5], L = 50, HW = 15, MX = 20, MZ = 46, AL = rad(30), UP = 62, DN = 26, REST = -0.4;

/** A solid along w from w0 to w1, its ring in (u, v), placed by f(u, v, w). */
function oprism(P, f, ring, inner, w0, w1) {
  const a = ring.map((q) => P(...f(q.u, q.v, w0))), b = ring.map((q) => P(...f(q.u, q.v, w1)));
  const n0 = f(0, 0, w0), n1 = f(0, 0, w1);
  const vis = (n1[0] - n0[0]) * VIEW[0] + (n1[1] - n0[1]) * VIEW[1] + (n1[2] - n0[2]) * VIEW[2] > 0 ? w1 : w0;
  return { sil: poly(hull(a.concat(b))), crease: poly(inner.map((q) => P(...f(q.u, q.v, vis)))) };
}
/** The deck's outline: a lens, pointed at both ends, its sheer rising fore and aft. */
const lens = (k, inset) => Array.from({ length: 48 }, (_, i) => {
  const t = (i / 48) * Math.PI * 2, u = Math.cos(t) * (L - inset) * k;
  const w = (HW - inset) * k * Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.85);
  return [u, w, Math.pow(u / L, 2) * 7];
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.45);
  const ext = [];
  for (const s of [-60, 0, 60]) {
    const f = Math.PI + rad(s), d = [Math.cos(f) * Math.cos(AL), Math.sin(f) * Math.cos(AL), Math.sin(AL)];
    ext.push([MX + d[0] * UP, d[1] * UP, MZ + d[2] * UP], [MX - d[0] * DN, -d[1] * DN, MZ - d[2] * DN]);
  }
  fit(C, ext.concat([[-L, 0, 19], [L, 0, 19], [0, HW, 12], [0, -HW, 12], [0, 0, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const sp = [[-L, 0, 10], [L, 0, 10], [0, 0, 0], [MX, 0, MZ + 30]].map((q) => P(...q));
  const xs = sp.map((q) => q[0]), ys = sp.map((q) => q[1]);
  const BX = [Math.min(...xs), Math.max(...xs), Math.min(...ys) - 10, Math.max(...ys) + 30];
  const g = mk("g", {}, svg);
  const keel = lens(0.55, 0).map(([x, y]) => P(x, y, 0));
  const deck = lens(1, 0).map(([x, y, z]) => P(x, y, 12 + z));
  const gun = lens(1, 2).map(([x, y, z]) => P(x, y, 12 + z));
  put(solid(g), { sil: poly(hull(keel.concat(deck))), crease: poly(gun) });
  mk("path", { d: open([P(-L + 4, 0, 18), P(-L - 2, 0, 21)]), class: "nf" }, g);
  const gm = mk("g", {}, g), gs = mk("g", {}, g);
  put(solid(gm), prism(P, front, circ(2.4, 16), circ(1.6, 16), 12, MZ + 3));
  const sail = mk("path", { class: "sil hi" }, gs), seam = mk("path", { class: "nf lo" }, gs), yard = solid(gs);

  const sw = spring(max * REST);
  let last = NaN, near = null;
  function draw() {
    const s = sw.x;
    if (Math.abs(s - last) < 0.01) return;
    last = s;
    const f = Math.PI + rad(s), d = [Math.cos(f) * Math.cos(AL), Math.sin(f) * Math.cos(AL), Math.sin(AL)];
    const e1 = [-Math.sin(f), Math.cos(f), 0], e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
    const at = (u, v, w) => [MX + d[0] * w + e1[0] * u + e2[0] * v, d[1] * w + e1[1] * u + e2[1] * v, MZ + d[2] * w + e1[2] * u + e2[2] * v];
    const head = at(0, 0, UP), tack = at(0, 0, -DN), clew = [MX + Math.cos(f) * 56, Math.sin(f) * 56, 17];
    sail.setAttribute("d", poly([P(...head), P(...tack), P(...clew)]));
    const mid = [(tack[0] + clew[0]) / 2, (tack[1] + clew[1]) / 2, (tack[2] + clew[2]) / 2];
    seam.setAttribute("d", open([P(...at(0, 0, UP * 0.35)), P(...mid)]));
    put(yard, oprism(P, at, circ(1.8, 12), circ(1.1, 12), -DN - 2, UP + 2));
    const nr = head[0] + head[1] + clew[0] + clew[1] > 2 * MX;
    if (nr !== near) { near = nr; if (nr) gm.after(gs); else gs.after(gm); }
  }

  const B = register(stage, (dt) => { const m = stepS(sw, dt); draw(); return m; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    sw.t = over === null ? max * REST : (over * 2 - 1) * max;
    read.textContent = over === null ? "rest" : `${Math.round(sw.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      over = x < BX[0] - 10 || x > BX[1] + 10 || y < BX[2] || y > BX[3] ? null : clamp((x - BX[0]) / (BX[1] - BX[0]), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "felucca",
  means: "A felucca: the pointer swings the long lateen yard round the short mast, and the triangular sail swings with it.",
  rules: [1, 3, 5, 6],
  range: [20, 45, 60],
  tour: [[116, 201], [289, 287], [254, 270], null],
  mount,
});
