/**
 * Boomkin: the stern of a small boat, a flared hull with a rudder hung on
 * its transom, and a spar run out over the stern through an iron band, a
 * sheet block hanging from its end. The pointer is where the spar's end should
 * be: it slides outboard or in on a spring, the block riding with it. At rest
 * it stands part way out, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (a spring on the spar's reach); the hit is
 * the pointer on a fixed plane at the spar's height, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj, fillet,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 30, ZS = 33.5, RS = 2.6, LEN = 70, EMIN = 16, EMAX = 62, REST = 36;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-114, 0, 0], [-40, -28, ZT], [-40, 28, 0], [EMAX + 4, 0, ZS + 4], [EMAX, 0, ZS - 24], [14, 0, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  function oring(c, d, r, n = 20) {
    const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  }
  const g = mk("g", {}, svg);
  // the hull: a narrow keel foot flaring to a wide deck with a pointed bow, hull of the two outlines
  const TOPO = [[0, -22], [-40, -28], [-80, -22], [-114, 0], [-80, 22], [-40, 28], [0, 22]];
  const ring = (k, dx, z) => fillet(TOPO.map(([x, y]) => P(x * k + dx, y * k, z)), [3, 20, 20, 4, 20, 20, 3]);
  const hs = solid(g);
  put(hs, { sil: poly(hull(ring(0.8, -10, 4).concat(ring(1, 0, ZT)))), crease: poly(ring(0.93, -3, ZT)) });
  // the rudder, a plate hung on the transom
  const blade = fillet([[0, 30], [5, 30], [5, 20], [15, 8], [13, 2], [1, 4]].map(([x, z]) => P(x, 0, z)), [1, 1, 2, 3, 3, 1]);
  mk("path", { d: poly(blade), class: "" }, g);
  const [cr, ci] = rings(-74, -4, -66, 4, 2, 1);
  put(solid(g), prism(P, front, cr, ci, ZT, ZT + 2));
  const spar = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  mk("path", { d: poly(hull(oring([-3, 0, ZS], [1, 0, 0], RS + 1.6).concat(oring([1, 0, ZS], [1, 0, 0], RS + 1.6)))), class: "" }, g);
  mk("path", { d: seg(P(-1, 0, ZS - RS - 1.6), P(-1, 0, ZT)), class: "nf" }, g);
  const sheet = mk("path", { class: "nf lo" }, g), block = mk("path", { class: "" }, g), sheave = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(e) {
    if (e === last) return;
    last = e;
    const a = [e - LEN, 0, ZS], b = [e, 0, ZS], endR = oring(b, [1, 0, 0], RS - 0.6);
    spar.setAttribute("d", poly(hull(oring(a, [1, 0, 0], RS).concat(endR))));
    cap.setAttribute("d", poly(endR));
    const bc = [e - 3, 0, ZS - 11];
    block.setAttribute("d", poly(oring(bc, [0, 1, 0], 4.6, 24)) + seg(P(e - 3, 0, ZS - RS), P(e - 3, 0, ZS - 6.6)));
    sheave.setAttribute("d", poly(oring(bc, [0, 1, 0], 2.2, 16)));
    sheet.setAttribute("d", open([P(e - 3, 0, ZS - 15.6), P(-6, 10, ZT)]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    spar.classList.add("hi");
    read.textContent = over === null ? "rest" : `${Math.round(sp.t * 2)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, ZS); over = clamp(x + y, EMIN, EMAX); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bumpkin",
  means: "A spar run out over a boat's stern through an iron band: it slides outboard or back in toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[350, 195], [241, 140], [300, 168], null],
  mount,
});
