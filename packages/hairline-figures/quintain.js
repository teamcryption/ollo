/**
 * Quintain: the jousting target, a post on a cross foot with a pivoting arm,
 * a shield hung from one end and a sandbag on a chain from the other. The
 * pointer is the lance: strike the shield and the arm spins round on its
 * pivot, swinging the sandbag to where the shield was, and the shield goes
 * bright. At rest the shield faces the rider, its boss bright. The slider is
 * how far the arm swings round.
 *
 * The pattern: a discrete strike (a 700ms tween on one angle); the hit is the
 * shield's rest pose on screen, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, poly, prism, proj, rings, seg,
  tween, tset, tval, tdone, disposer, mk, place, pointer, put, register, solid,
} = HL;

const ZA = 66, REST = -0.62, SH = [[23, ZA - 1], [39, ZA - 1], [39, 52], [31, 40], [23, 52]], BAG = -25;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([40 * Math.cos(a), 40 * Math.sin(a), ZA + 3], [40 * Math.cos(a), 40 * Math.sin(a), 38], [16 * Math.cos(a), 16 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const postG = mk("g", {}, g);
  const [f1, f1i] = rings(-17, -3, 17, 3, 1.6, 0.8), [f2, f2i] = rings(-3, -17, 3, 17, 1.6, 0.8);
  put(solid(postG), prism(P, front, f1, f1i, 0, 3.5));
  put(solid(postG), prism(P, front, f2, f2i, 0, 3.5));
  put(solid(postG), prism(P, front, circ(5.5, 28), circ(4.4, 28), 3.5, 7));
  put(solid(postG), prism(P, front, circ(2.8, 20), null, 7, ZA - 3));
  put(solid(postG), prism(P, front, circ(4.2, 24), circ(3.2, 24), ZA - 3, ZA));
  const shieldG = mk("g", {}, g), back = mk("path", {}, shieldG), face = mk("path", { class: "sil" }, shieldG);
  const boss = mk("circle", { r: 1.9, class: "dot" }, shieldG);
  const bagG = mk("g", {}, g), chain = mk("path", { class: "nf lo" }, bagG), sack = solid(bagG);
  const arm = solid(g);
  const [ar, ai] = rings(BAG - 3, -1.7, 40, 1.7, 1.2, 0.6);
  const outline = fillet(SH, [1.5, 1.5, 4, 2, 4], 4);
  const tw = tween(REST);
  let drawn = NaN, order = "", struck = false, swing = Math.PI * value;

  function draw(now) {
    const a = tval(tw, now);
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c, side = nx + ny > 0 ? 1 : -1;
    const sheet = (o) => outline.map(([q, z]) => P(q * c + nx * o, q * s + ny * o, z));
    back.setAttribute("d", poly(sheet(-1.1 * side)));
    face.setAttribute("d", poly(sheet(1.1 * side)));
    place(boss, P(31 * c + nx * 1.2 * side, 31 * s + ny * 1.2 * side, 55));
    const bx = BAG * c, by = BAG * s;
    chain.setAttribute("d", seg(P(bx, by, ZA), P(bx, by, 50)));
    put(sack, prism(P, front, circ(5, 28).map((q) => ({ ...q, u: q.u + bx, v: q.v + by })), circ(3.8, 28).map((q) => ({ ...q, u: q.u + bx, v: q.v + by })), 34, 50));
    put(arm, prism(P, front, turn(ar, a), turn(ai, a), ZA, ZA + 3));
    const parts = [[postG, 0], [shieldG, 31 * (c + s)], [bagG, BAG * (c + s)]].sort((p, q) => p[1] - q[1]);
    const key = parts.map((p) => (p[0] === postG ? "p" : p[0] === bagG ? "b" : "s")).join("");
    if (key !== order) { order = key; for (const [el] of parts) g.appendChild(el); g.appendChild(arm.g); }
  }

  const B = register(stage, (dt, now) => { draw(now); return !tdone(tw, now); });
  bag.add(B.unregister);

  // the shield's rest pose on screen: the strike zone, which never moves
  const zone = outline.map(([q, z]) => P(q * Math.cos(REST), q * Math.sin(REST), z));
  const xs = zone.map((p) => p[0]), ys = zone.map((p) => p[1]);
  const box = [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8];

  function retarget() {
    tset(tw, struck ? REST + swing : REST, performance.now(), 0);
    face.classList.toggle("hi", struck);
    boss.setAttribute("class", struck ? "dot off" : "dot");
    read.textContent = struck ? Math.round((swing * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const hit = p[0] > box[0] && p[0] < box[2] && p[1] > box[1] && p[1] < box[3];
      if (hit !== struck) { struck = hit; retarget(); }
    },
    leave: () => { if (struck) { struck = false; retarget(); } },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { swing = Math.PI * v; if (struck) retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "quintain",
  means: "A jousting quintain: strike the shield and the arm spins round on its post, swinging the sandbag to where the shield was.",
  rules: [1, 4, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[283, 142], [110, 225], [286, 150], null],
  mount,
});
