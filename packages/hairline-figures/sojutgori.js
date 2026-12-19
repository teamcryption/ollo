/**
 * Soju still: a Korean sojutgori, a round clay pot with an hourglass still
 * standing on it, a spout running out of its waist, and a domed cooling
 * bowl sitting on top. The pointer is the heat: the nearer it comes, the
 * hotter the still and the higher the bowl lifts off, leaning toward the
 * pointer. At rest the bowl sits just ajar, bright. The slider is how
 * quickly it answers.
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on a
 * fixed plane through the still, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const ZS = 50, REST = 2, MAX = 20, LEAN = 7;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const tube = (P, x, cy, cz, r) => { const o = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; o.push(P(x, cy + r * Math.cos(a), cz + r * Math.sin(a))); } return o; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [34, 0, 36], [0, 0, ZS + MAX + 10], [-5, -5, ZS + MAX + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  function lathe(par, prof, x = 0, y = 0, cls = "sil") {
    const pts = prof.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z));
    const [rt, zt] = prof[prof.length - 1];
    const sil = mk("path", { class: cls, d: poly(hull(pts)) }, par);
    const cr = mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(x, y, rt - 1.4), front), zt)) }, par);
    return { sil, cr };
  }
  // the clay pot, the still's lower and upper halves, the spout at its waist
  lathe(mk("g", {}, g), [[14, 0], [20, 6], [23, 13], [21, 21], [15, 26]]);
  lathe(mk("g", {}, g), [[14, 26], [18, 32], [16, 37], [11, 40]]);
  lathe(mk("g", {}, g), [[11, 40], [16, 45], [19, ZS]]);
  const sp = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(tube(P, 10, 0, 43, 3).concat(tube(P, 34, 0, 36, 1.8)))) }, sp);
  mk("path", { class: "nf lo", d: poly(tube(P, 34, 0, 36, 1)) }, sp);
  // the cooling bowl, drawn each frame
  const bg = mk("g", {}, g);
  const bowl = mk("path", { class: "sil hi" }, bg), rim = mk("path", { class: "nf lo" }, bg);

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const lx = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), ly = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const z0 = ZS + h.x, x = lx.x, y = ly.x, key = [z0, x, y].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const pts = [[9, 0], [14, 2], [18, 6], [21, 10]].flatMap(([r, z]) => ringAt(P, disc(x, y, r), z0 + z));
    bowl.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", open(ringAt(P, run(disc(x, y, 19.4), front), z0 + 10)));
  }
  const B = register(stage, (dt) => { const m = [stepS(h, dt), stepS(lx, dt), stepS(ly, dt)].some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  function set(s, ux = 0, uy = 0) {
    h.t = s == null ? REST : 5 + s * (MAX - 5);
    lx.t = s == null ? 0 : ux * LEAN * s;
    ly.t = s == null ? 0 : uy * LEAN * s;
    read.textContent = s == null ? "rest" : `${Math.round(70 + s * 28)}°C`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 30), d = Math.hypot(x, y);
      if (d > 72) return set(null);
      set(clamp(1 - d / 60, 0, 1), d > 1 ? x / d : 0, d > 1 ? y / d : 0);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { for (const s of [h, lx, ly]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "sojutgori",
  means: "A Korean soju still: the nearer the pointer, the hotter it runs and the higher the cooling bowl lifts toward it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [200, 170], [250, 200], null],
  mount,
});
