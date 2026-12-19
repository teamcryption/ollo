/**
 * Quipu: an Andean knotted-cord record, a thick main cord held level with
 * nine pendant cords of different lengths hanging from it, each with a
 * cluster of knots for its tens and one for its units. The pointer picks a
 * cord by where it is along the main cord: that cord swings out toward the
 * reader and its knots slide down into place, its neighbours swing a little
 * after it. At rest the cords hang at uneven leans, one bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (toaster); the hit is each cord's
 * rest centre on screen, which never moves.
 */
const { Cam, clamp, facing, fit, open, prism, proj, rad, rings, tset, tval, tween, tdone, disposer, mk, pointer, place, put, register, solid } = HL;

const N = 9, DX = 9.5, X0 = -38, ZT = 70, LEN = [40, 30, 46, 36, 50, 33, 43, 28, 38];
const VAL = [12, 31, 25, 4, 42, 13, 22, 30, 15], REST = [0.5, 0.15, 0.7, 0.3, 0.9, 0.35, 0.2, 0.6, 0.4], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const S = 3.1, C = Cam(45, 0.5, S);
  fit(C, [[X0 - 6, 0, ZT + 3], [X0 + (N - 1) * DX + 6, 0, ZT + 3], [X0, 30, ZT - 40], [X0 + (N - 1) * DX, 30, ZT - 50], [X0, -4, ZT - 50]], 200, 178);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const cords = LEN.map((len, i) => {
    const x = X0 + i * DX, t = Math.floor(VAL[i] / 10), u = VAL[i] % 10;
    const knots = Array.from({ length: t + u }, (_, j) => ({ end: j < t ? 8 + j * 3 : len - 6 - (t + u - 1 - j) * 3, start: 3 + j * 1.6 }));
    return { i, x, len, line: mk("path", { class: "nf sil" }, g), knots, act: tween(REST[i]), last: NaN };
  });
  cords.forEach((c) => c.knots.forEach((k) => { k.el = mk("circle", { class: "dot m", r: 2 }, g); }));
  // the main cord: one long rounded solid the pendants hang from
  const [ring, inner] = rings(X0 - 6, -1.6, X0 + (N - 1) * DX + 6, 1.6, 1.6, 0.6);
  put(solid(g), prism(P, front, ring, inner, ZT, ZT + 3.2));

  function draw(c, a) {
    if (a === c.last) return;
    c.last = a;
    const b = rad(-4 + 30 * a), at = (d) => P(c.x, Math.sin(b) * d, ZT - Math.cos(b) * d);
    c.line.setAttribute("d", open([at(0), at(c.len)]));
    c.knots.forEach((k) => place(k.el, at(k.start + (k.end - k.start) * clamp(a, 0, 1))));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    cords.forEach((c) => { draw(c, tval(c.act, now)); if (!tdone(c.act, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each cord's rest centre on screen, nearest by x, within the cords' height
  const mid = cords.map((c) => P(c.x, 0, ZT - c.len / 2));
  function hit([sx, sy]) {
    let best = -1, bd = DX * S;
    mid.forEach((m, i) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return -1;
    const top = P(cords[best].x, 0, ZT + 6)[1], bot = P(cords[best].x, 0, ZT - cords[best].len - 6)[1];
    return sy > top && sy < bot ? best : -1;
  }

  let act = -2;
  function choose(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cords.forEach((c, i) => {
      const d = Math.abs(i - a), to = a < 0 ? REST[i] : d === 0 ? 1 : Math.max(0.1, 0.5 - 0.15 * d);
      tset(c.act, to, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      const on = i === (a < 0 ? FAV : a);
      c.line.classList.toggle("hi", on);
      c.knots.forEach((k) => k.el.setAttribute("class", on ? "dot" : "dot m"));
    });
    read.textContent = a < 0 ? "rest" : String(VAL[a]).padStart(2, "0");
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "quipu",
  means: "A knotted-cord record: the cord under the pointer swings out and its knots slide into place; its neighbours follow a little.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[143, 114], [225, 155], [310, 224], null],
  mount,
});
