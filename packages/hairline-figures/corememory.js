/**
 * Core memory: a plane of ferrite cores threaded on wires strung between two
 * bars on a board. Each core stands on its wire, turned one way for a 1 and the
 * other for a 0, so it shows face-on or edge-on. The pointer picks a core: the
 * cores around it flip state, spreading out from it, and the sense wire of its
 * row lifts. At rest a mixed word is stored, one core bright. The slider is the
 * reach of the flip, in cells.
 *
 * The pattern: a field picked on a fixed plane (terrain); stagger by distance.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, unproj, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, SP = 16, R = 5, T = 1.4, H = 3, ZC = 12, E = 46, X0 = -(N - 1) * SP / 2;
const REST = [1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1], FAV = 12;
const ON = 130, OFF = 50;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-E, -E, 0], [E, E, 0], [E, -E, 0], [-E, E, 0], [0, 0, ZC + R + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-E, -E, E, E, 7, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, H));
  const bar = (x0, x1) => { const [r, i] = rings(x0, -E + 4, x1, E - 4, 2.5, 0.8); put(solid(g), prism(P, front, r, i, H, ZC + 3)); };
  bar(-E + 2, -E + 8);

  const rows = [], cores = [];
  for (let j = 0; j < N; j++) {
    const wire = { el: mk("path", { class: "nf lo" }, g), lift: tween(0), last: NaN, y: X0 + j * SP };
    rows.push(wire);
    for (let i = 0; i < N; i++) {
      const k = j * N + i, grp = mk("g", {}, g);
      cores.push({ k, i, j, c: [X0 + i * SP, X0 + j * SP], sil: mk("path", { class: "sil" }, grp), hole: mk("path", { class: "nf lo" }, grp), a: tween(REST[k] ? ON : OFF), last: NaN, bit: REST[k] });
    }
  }
  bar(E - 8, E - 2);

  function drawCore(c, phi) {
    if (phi === c.last) return;
    c.last = phi;
    const a = (phi * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], s = n[0] + n[1] >= 0 ? 1 : -1;
    const ring = (off, r) => Array.from({ length: 24 }, (_, q) => {
      const t = (q / 24) * Math.PI * 2;
      return P(c.c[0] + n[0] * off + r * Math.cos(t) * u[0], c.c[1] + n[1] * off + r * Math.cos(t) * u[1], ZC + r * Math.sin(t));
    });
    c.sil.setAttribute("d", poly(hull(ring(T, R).concat(ring(-T, R)))));
    c.hole.setAttribute("d", poly(ring(s * T, R * 0.45)));
  }
  function drawWire(w, h) {
    if (h === w.last) return;
    w.last = h;
    const pts = [];
    for (let q = 0; q <= 24; q++) { const x = -E + 8 + (q / 24) * (2 * E - 16); pts.push(P(x, w.y, ZC + h * Math.sin((q / 24) * Math.PI))); }
    w.el.setAttribute("d", open(pts));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cores.forEach((c) => { drawCore(c, tval(c.a, now)); if (!tdone(c.a, now)) moving = true; });
    rows.forEach((w) => { drawWire(w, tval(w.lift, now)); if (!tdone(w.lift, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    const i = Math.round((x - X0) / SP), j = Math.round((y - X0) / SP);
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), ai = a % N, aj = Math.floor(a / N);
    cores.forEach((c) => {
      const d = a < 0 ? 0 : Math.hypot(c.i - ai, c.j - aj);
      c.bit = a >= 0 && d <= reach + 0.01 ? 1 - REST[c.k] : REST[c.k];
      tset(c.a, c.bit ? ON : OFF, now, d * 45);
      c.sil.classList.toggle("hi", c.k === (a < 0 ? FAV : a));
    });
    rows.forEach((w, j) => tset(w.lift, a >= 0 && j === aj ? 9 : 0, now, 0));
    read.textContent = a < 0 ? "rest" : cores.filter((c) => c.j === aj).map((c) => c.bit).join("");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "corememory",
  means: "A core memory plane: the cores around the pointer flip state, spreading out from it, and the sense wire of its row lifts.",
  rules: [1, 2, 5, 6],
  range: [0, 1.5, 3],
  tour: [[175, 120], [205, 150], [230, 178], null],
  mount,
});
