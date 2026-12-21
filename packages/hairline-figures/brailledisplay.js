/**
 * Braille display: a slim refreshable bar with six cells of six pins each, a
 * row of routing keys before them and two thumb keys on the front. Where the
 * pointer reads, the cells raise their dot patterns, each pin on its own
 * spring, the cell under it fully and bright, its neighbours less. At rest
 * three cells stand raised, the middle bright. The slider is the reach, in cells.
 *
 * The pattern: a continuous field along one row; the hit is on the plane of
 * the bar's top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 6, PITCH = 19, X0 = 16, L = X0 * 2 + (NC - 1) * PITCH + 6, W = 46, TZ = 9, H = 6.5;
const PAT = [[1, 0, 1, 1, 0, 0], [1, 1, 0, 0, 1, 0], [0, 1, 1, 0, 1, 1], [1, 0, 0, 1, 1, 1], [1, 1, 1, 0, 0, 1], [0, 1, 0, 1, 1, 0]];
const REST = [0, 0, 0, 0.5, 1, 0.5], FAV = 4;
const falloff = (u) => (u <= 0 ? 1 : u <= 0.5 ? 1 - u * 1.2 : u <= 1 ? 0.4 - (u - 0.5) * 0.8 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [0, 0, TZ + H + 2], [L, 0, TZ + H + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const flat = (x0, y0, x1, y1, z, cls) => { const pts = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]; return mk("path", { d: poly(fillet(pts, pts.map(() => 0.8), 3)), class: cls }, g); };

  // the bar, its reading strip, the routing keys and two thumb keys
  block(0, 0, L, W, 6, 1.6, 0, TZ);
  flat(X0 - 6, 8, L - X0 + 2, 30, TZ, "nf lo");
  for (let c = 0; c < NC; c++) flat(X0 + c * PITCH - 1, 33, X0 + c * PITCH + 7, 36, TZ, "nf lo");

  // the pins, far to near
  const pins = [];
  for (let c = 0; c < NC; c++) for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++) {
    const x = X0 + c * PITCH + col * 6, y = 13 + row * 6;
    pins.push({ c, bit: PAT[c][col * 3 + row], x, y, ring: circ(1.9, 14).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), inner: circ(1.1, 14).map((q) => ({ ...q, u: q.u + x, v: q.v + y })) });
  }
  pins.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const p of pins) { p.el = solid(g); p.rest = p.bit * REST[p.c] * H; p.sp = spring(p.rest, { eps: 0.02 }); p.drawn = NaN; }
  for (const x of [L * 0.3, L * 0.7]) {
    const k = block(x - 9, W - 1, x + 9, W + 1.5, 1.2, 0.5, 2.5, 6.5);
    k.g.parentNode.append(k.g);
  }

  function draw(p) {
    const h = clamp(p.sp.x, 0, H);
    if (h === p.drawn) return;
    p.drawn = h;
    put(p.el, prism(P, front, p.ring, p.inner, TZ - 0.5, TZ + 0.6 + h));
  }
  const B = register(stage, (dt) => { let m = false; for (const p of pins) { if (stepS(p.sp, dt)) m = true; draw(p); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const a = over === null ? -1 : clamp(Math.round((over - X0 - 3) / PITCH), 0, NC - 1);
    for (const p of pins) {
      p.sp.t = over === null ? p.rest : p.bit * H * falloff(Math.abs(p.c - a) / RAD);
      p.el.sil.classList.toggle("hi", over === null ? p.c === FAV : p.c === a);
    }
    read.textContent = a < 0 ? "rest" : "cell " + (a + 1);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      over = x > -4 && x < L + 4 && y > -8 && y < W + 8 ? x : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "brailledisplay",
  means: "A refreshable braille bar of six cells: where the pointer reads, the cells raise their dot patterns, the one under it fully.",
  rules: [1, 3, 5, 9],
  range: [1, 2, 3.5],
  tour: [[151, 132], [205, 165], [262, 200], null],
  mount,
});
