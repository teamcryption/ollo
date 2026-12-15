/**
 * Glass pavilion: a long one-room house, a thin flat roof on eight steel
 * columns over a stone platform, glass walls between them, and inside a
 * timber core, a sofa and a low table. The pointer opens it up: the glass
 * panels fold open from where it stands and the roof floats off its
 * columns. At rest one panel is ajar and bright. The slider is the opening.
 *
 * The pattern: a continuous input (springs), nearest bay first; the hit is
 * the panels' shut places along the screen, which never move.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 51, D = 25, Z = 4, H = 25, BAY = 34, FAV = 2;
const REST = [0.15, 0, 0.5], RLIFT = 2.5;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[58, 46, 0], [-58, 46, 0], [58, -31, 0], [-57, -31, 0], [-57, -31, Z + H + 25]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 1) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  box(-57, -31, 57, 31, 0, Z, 1.6, 1.4);
  box(-20, 31, 45, 45, 0, 2, 1.4, 1.2);
  const cols = (y) => { for (let k = 0; k < 4; k++) put(solid(g), prism(P, front, disc(-L + k * BAY, y, 1.3), null, Z, Z + H)); };
  cols(-D);
  // inside: the timber core with its door, a sofa and a round table
  box(-40, -17, -14, -3, Z, Z + 19, 1, 1.2);
  mk("path", { class: "nf lo", d: [-34, -28, -22].map((x) => seg(P(x, -3, Z), P(x, -3, Z + 19))).join("") + [-10].map((y) => seg(P(-14, y, Z), P(-14, y, Z + 19))).join("") }, g);
  box(4, -16, 36, -11, Z, Z + 11, 1.6, 1);
  box(4, -11, 36, -1, Z, Z + 5.5, 1.6, 1);
  put(solid(g), prism(P, front, disc(20, 10, 1.2), null, Z, Z + 5));
  put(solid(g), prism(P, front, disc(20, 10, 6.5, 36), disc(20, 10, 5.5, 36), Z + 5, Z + 6));

  // the glass: clear panes, so what is inside shows through them
  mk("path", { class: "nf lo", d: [[-D, 0], [0, D]].map(([a, b]) => poly([P(L, a + 1.5, Z), P(L, b - 1.5, Z), P(L, b - 1.5, Z + H), P(L, a + 1.5, Z + H)])).join("") }, g);
  cols(D);
  const panes = [];
  for (let k = 0; k < 6; k++) {
    const bay = k >> 1, x0 = -L + 1.5 + bay * BAY + (k % 2 ? 15.5 : 0);
    panes.push({ k, bay, x0, dir: k % 2 ? 1 : -1, el: mk("path", { class: "nf" }, g), sh: mk("path", { class: "nf lo" }, g) });
  }
  const roof = solid(g), hatch = solid(g);
  const sp = REST.map((v) => spring(v)), rs = spring(RLIFT);

  let key = "";
  function draw() {
    const k2 = sp.map((s) => s.x.toFixed(3)).join() + rs.x.toFixed(3);
    if (k2 === key) return;
    key = k2;
    for (const p of panes) {
      const o = sp[p.bay].x * 14.5, x0 = p.x0 + (p.dir > 0 ? o : 0), x1 = p.x0 + 15.5 - (p.dir < 0 ? o : 0), y = D;
      // each leaf folds against its column as it opens
      const z0 = Z + 0.5, z1 = Z + H - 0.5, n = o * 0.9;
      const a = p.dir < 0 ? [x0, y] : [x1, y], b = p.dir < 0 ? [x1, y + n] : [x0, y + n];
      p.el.setAttribute("d", poly([P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)]));
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      p.sh.setAttribute("d", seg(P(m[0], m[1], z0 + 8), P(m[0], m[1], z0 + 14)));
    }
    const z = Z + H + rs.x;
    put(roof, prism(P, front, ...rings(-57, -31, 57, 31, 1.6, 2), z, z + 3));
    put(hatch, prism(P, front, ...rings(-38, -15, -18, -5, 1.4, 1.2), z + 3, z + 6));
  }
  const B = register(stage, (dt) => {
    let m = stepS(rs, dt);
    for (const s of sp) if (stepS(s, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  const mids = [0, 1, 2].map((k) => P(-L + BAY * (k + 0.5), D, Z + H / 2)[0]);
  let over = -1;
  function retarget() {
    sp.forEach((s, k) => { s.t = over < 0 ? REST[k] : clamp(1 - 0.35 * Math.abs(k - over), 0, 1) * amt; });
    rs.t = over < 0 ? RLIFT : 19 * amt;
    for (const p of panes) { const on = p.bay === (over < 0 ? FAV : over); p.el.classList.toggle("hi", on); }
    read.textContent = over < 0 ? "rest" : (sp.reduce((s, q) => s + q.t, 0) * 3.2).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      let b = -1, bd = 70;
      mids.forEach((m, k) => { const d = Math.abs(m - p[0]); if (d < bd) { bd = d; b = k; } });
      over = p[1] > 30 && p[1] < 300 ? b : -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "glasshouse",
  means: "A glass pavilion on steel columns: its panes fold open from the bay under the pointer and the thin roof floats up.",
  rules: [1, 2, 5, 6],
  range: [0.5, 0.9, 1],
  tour: [[110, 150], [165, 180], [220, 210], null],
  mount,
});
