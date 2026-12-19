/**
 * Belisha beacon: an amber globe on a striped pole, standing in a kerb-side
 * slab, as at a zebra crossing. The pointer is someone stepping up to cross:
 * the nearer it comes, the more of the globe's lamp lights and it blinks.
 * At rest the globe stands steady, its outline bright.
 *
 * The pattern: a continuous level (a spring on nearness), shown as the lamp's
 * dots lit; the hit is the distance to the globe's rest point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZG = 98, RG = 12, N = 6, BAND = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-34, -34, 0], [34, 34, 0], [-34, 34, 0], [34, -34, 0], [0, 0, ZG + RG + 3], [-RG, RG, ZG], [RG, -RG, ZG]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-34, -34, 34, 34, 6, 1.6), 0, 4));
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), 4, 9));
  const pole = circ(3, 24);
  put(solid(g), prism(P, front, pole, null, 9, ZG - RG + 2));
  let bands = "";
  for (let z = 9 + BAND; z < ZG - RG; z += BAND) bands += open(ringAt(P, run(pole, front), z));
  mk("path", { class: "nf lo", d: bands }, g);
  const pts = [];
  for (let k = -8; k <= 8; k++) {
    const t = (k / 8) * (Math.PI / 2), z = ZG + RG * Math.sin(t), r = RG * Math.cos(t);
    pts.push(...ringAt(P, circ(Math.max(r, 0.01), 32), z));
  }
  const globe = mk("path", { class: "sil hi", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RG, 40), front), ZG)) }, g);
  put(solid(g), prism(P, front, circ(4, 20), circ(3, 20), ZG + RG - 1.5, ZG + RG + 2));
  const dots = [];
  for (let i = 0; i < N; i++) {
    const t = Math.PI / 4 + ((i - (N - 1) / 2) / N) * Math.PI * 0.9, z = ZG + 2;
    const r = RG - 1.2;
    const d = flatDot(g, C, 1.2, "dot off");
    place(d, P(r * Math.cos(t), r * Math.sin(t), z));
    dots.push(d);
  }
  const hub = P(0, 0, ZG);

  const lv = spring(0);
  let ph = 0, over = false, shown = "", fast = value;
  function draw() {
    const on = !over || ph % 1 < 0.55;
    const lit = over && on ? Math.round(clamp(lv.x, 0, 1) * N) : 0;
    const key = on + "," + lit;
    if (key === shown) return;
    shown = key;
    globe.classList.toggle("hi", on);
    dots.forEach((d, i) => d.setAttribute("class", i < lit ? "dot" : i < lit + 1 && over ? "dot m" : "dot off"));
  }
  const B = register(stage, (dt) => {
    const m = stepS(lv, dt);
    if (over) ph += dt * (0.6 + 1.4 * lv.x) * fast;
    draw();
    return over || m;
  });
  bag.add(B.unregister);

  function retarget(near) {
    lv.t = over ? near : 0;
    read.textContent = over ? Math.round(near * 100) + "%" : "rest";
    if (!over) ph = 0;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - hub[0], p[1] - hub[1]);
      over = d < 190;
      retarget(clamp(1 - (d - 14) / 150, 0.1, 1));
    },
    leave: () => { over = false; retarget(0); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(0);
  draw();
  return {
    set: (v) => { fast = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "belisha",
  means: "A Belisha beacon on its striped pole: the nearer the pointer, the more of its amber globe lights and blinks.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 46], [260, 150], [140, 240], null],
  mount,
});
