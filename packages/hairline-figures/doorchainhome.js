/**
 * Front door peephole: a front door in its casing on a house wall, a canopy
 * over it, a step, a side window, and a fisheye lens bubble at eye height. A
 * visitor waits on the path. The pointer is where the visitor stands: they
 * walk there on a spring, dashed sight lines run from the lens to them, and a
 * dot inside the bubble shows where the lens sees them. At rest the lens is
 * bright and the visitor waits off to one side. The slider is how quickly
 * the visitor walks.
 *
 * The pattern: a continuous aim on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const REST = [20, 50], LZ = 42, LR = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.05, C = Cam(45, 0.5, S);
  fit(C, [[-34, -8, -3], [34, -8, 74], [-34, 62, -3], [34, 62, -3], [-30, -8, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const flat = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  flat(-34, -8, 34, 62, -3, 0, 4, 2);
  flat(-30, -8, 30, -1, 0, 74, 1.5, 0.8);
  // casing, door, its panels and knob
  flat(-13.5, -1, 13.5, -0.2, 0, 57, 0.4, 0.2);
  flat(-11, -1, 11, 0.6, 2, 54, 0.4, 0.2);
  const panel = (x0, x1, z0, z1) => open([P(x0, 0.6, z0), P(x1, 0.6, z0), P(x1, 0.6, z1), P(x0, 0.6, z1), P(x0, 0.6, z0)]);
  mk("path", { class: "nf lo", d: panel(-7, 7, 7, 24) + panel(-7, 7, 29, 34) }, g);
  flat(6.5, 0.6, 9, 2.4, 26, 28.4, 1, 0.3);
  // the chain guard on the door's edge, its chain hanging in a loop
  flat(-10, 0.6, -7.5, 1.4, 29, 33, 0.4, 0.2);
  const chain = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; chain.push(P(-8.8 + 6 * t, 1.6, 30 - 4 * Math.sin(Math.PI * t))); }
  mk("path", { class: "nf", d: open(chain) }, g);
  // side window with its bars
  flat(17, -1, 27, -0.2, 26, 50, 0.6, 0.3);
  mk("path", { class: "nf lo", d: seg(P(22, -0.2, 27), P(22, -0.2, 49)) + seg(P(17.5, -0.2, 38), P(26.5, -0.2, 38)) }, g);
  // canopy and step
  flat(-17, -1, 17, 9, 60, 62.5, 1.6, 0.8);
  flat(-15, -1, 15, 9, 0, 4, 1.6, 0.8);

  // the lens bubble: a disc standing out of the door, its rim, a dot for the visitor
  const disc = (r, y) => circ(r, 40).map((q) => P(q.u, y, LZ + q.v));
  const rim = mk("path", { class: "nf lo" }, g);
  const lens = mk("path", { class: "sil" }, g);
  const seen = mk("ellipse", { class: "dot m", rx: 1.6, ry: 1.6 }, g);

  const sight = mk("path", { class: "nf dash" }, g);
  const shadow = flatDot(g, C, 5.5, "dot off");
  const body = solid(g), head = mk("ellipse", { class: "sil" }, g);
  const BR = rings(-6, -3.6, 6, 3.6, 3.4, 1.2);

  const k0 = 100 * value, c0 = 18 * Math.sqrt(value);
  const vx = spring(REST[0], { k: k0, c: c0 }), vy = spring(REST[1], { k: k0, c: c0 });
  let over = false, drawn = "";

  function draw() {
    const key = vx.x.toFixed(2) + "," + vy.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const x = vx.x, y = vy.x;
    place(shadow, P(x, y, 0));
    const lr = LR + clamp((56 - y) / 40, 0, 1) * 3.5;
    rim.setAttribute("d", poly(disc(lr + 1.2, 0.7))); lens.setAttribute("d", poly(disc(lr, 1.6 + lr * 0.3)));
    put(body, prism(P, front, BR[0].map((q) => ({ ...q, u: q.u + x, v: q.v + y })), BR[1].map((q) => ({ ...q, u: q.u + x, v: q.v + y })), 0, 26));
    const h = P(x, y, 32), r = 5.2 * S;
    head.setAttribute("cx", h[0]); head.setAttribute("cy", h[1]);
    head.setAttribute("rx", r); head.setAttribute("ry", r);
    const L = P(0, 1.6, LZ);
    sight.setAttribute("d", seg(L, P(x - 5, y, 33)) + seg(L, P(x + 5, y, 30)));
    const d = P(clamp(-x / 26, -1, 1) * (LR - 2), 1.6, LZ - clamp((y - 16) / 40, 0, 1) * (LR - 2.4) + 1.2);
    place(seen, d);
    read.textContent = over ? Math.round(y * 4) + "cm" : "rest";
  }

  const B = register(stage, (dt) => { const a = stepS(vx, dt), b = stepS(vy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function mark() {
    lens.classList.toggle("hi", !over);
    body.sil.classList.toggle("hi", over);
    head.classList.toggle("hi", over);
    drawn = "";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -40 && x < 40 && y > 4 && y < 70;
      vx.t = over ? clamp(x, -26, 26) : REST[0];
      vy.t = over ? clamp(y, 16, 56) : REST[1];
      mark();
    },
    leave: () => { over = false; vx.t = REST[0]; vy.t = REST[1]; mark(); },
  }));
  bag.add(() => svg.replaceChildren());
  mark();
  draw();
  return {
    set: (v) => { for (const s of [vx, vy]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "doorchainhome",
  means: "A front door with a fisheye peephole: the visitor walks to the pointer, and the lens tracks them with sight lines.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[181, 211], [120, 230], [200, 265], null],
  mount,
});
