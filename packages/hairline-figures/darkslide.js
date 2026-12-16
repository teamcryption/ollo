/**
 * Dark slide: a sheet-film holder lying flat, its film window framed on top,
 * and the dark slide that covers the film half drawn from the near end, a
 * ridge across its grip. The pointer is the hand on the grip: the slide
 * follows it out along the holder on a spring, from nearly home to almost
 * clear. At rest it stands a little out, its grip bright. The slider is how
 * quickly the slide follows.
 *
 * The pattern: a continuous aim (a spring on one length); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, fit, prism, proj, rings, rrect, poly, unproj, spring, stepS, clamp, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -52, X1 = 22, W = 34, H = 8, MIN = 7, MAX = 52, REST = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[X0, -W, 0], [X1 + MAX + 6, W, 0], [X1 + MAX + 6, -W, 8], [X0, W, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(X0, -W, X1, W, 4, 1.6);
  put(solid(g), prism(P, front, hr, hi, 0, H));
  mk("path", { class: "nf lo", d: poly(rrect(X0 + 10, -W + 7, X1 - 8, W - 7, 2, 4).map((q) => P(q.u, q.v, H))) }, g);
  mk("path", { class: "nf lo", d: poly(rrect(X0 + 13, -W + 10, X1 - 11, W - 10, 1, 4).map((q) => P(q.u, q.v, H))) }, g);
  const plate = solid(g), grip = solid(g);
  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(s.x - drawn) < 1e-3) return;
    drawn = s.x;
    const e = X1 + s.x;
    put(plate, prism(P, front, rings(X1, -W + 3, e, W - 3, 1, 0.5)[0], null, 3, 4.6));
    put(grip, prism(P, front, ...rings(e - 5, -W + 3, e + 1, W - 3, 2, 0.8), 2, 7.5));
  }
  [plate, grip].forEach((p) => p.sil.classList.add("hi"));

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);
  const rest = () => { s.t = REST; read.textContent = "rest"; B.wake(); };

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > W + 26 || x < X0 - 20 || x > X1 + MAX + 30) return rest();
      const d = clamp(x - X1 + 3, MIN, MAX);
      s.t = d; read.textContent = `${(d / 4).toFixed(1)} cm`; B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "darkslide",
  means: "A sheet-film holder: the dark slide follows the pointer out of the holder, and slides back a little way home.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[175, 154], [267, 200], [317, 224], null],
  mount,
});
