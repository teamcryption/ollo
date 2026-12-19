/**
 * Lofting batten: a long thin strip lying on the lofting floor, held to its
 * curve by five lead ducks, each a heavy body with a beak hooked over the
 * strip. The pointer is where the line should run: the batten bows towards
 * it around the station under the pointer, the ducks ride along with it, and
 * the duck nearest is bright. At rest the batten holds a gentle sheer.
 * The slider is how far the batten may bend.
 *
 * The pattern: a continuous bend on two springs; the hit is on the floor.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 84, N = 5, XS = [-72, -36, 0, 36, 72], REST = [10, -9], SIG = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxB = 22 * value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-96, -40, -4], [96, 40, -4], [96, -40, 8], [-96, 40, 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-96, -40, 96, 40, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  // pencil line on the floor: the faired line the batten is set to
  mk("path", { class: "dash nf", d: poly([P(-L, 22, 0), P(L, 22, 0), P(L, 22.01, 0), P(-L, 22.01, 0)]) }, g);
  const bodies = XS.map(() => solid(g));
  const side = mk("path", { class: "lo" }, g), top = mk("path", { class: "sil" }, g);
  const beaks = XS.map(() => mk("path", { class: "sil" }, g));
  const cx = spring(REST[0]), bb = spring(REST[1]);
  let over = null, last = "", near = -1;

  const yAt = (x) => bb.x * Math.exp(-(((x - cx.x) / SIG) ** 2));
  function draw() {
    const key = cx.x.toFixed(2) + "," + bb.x.toFixed(2);
    if (key === last) return;
    last = key;
    const xs = [];
    for (let i = 0; i <= 48; i++) xs.push(-L - 6 + (i / 48) * (2 * L + 12));
    const a = xs.map((x) => [x, yAt(x) - 1.6]), b = xs.map((x) => [x, yAt(x) + 1.6]);
    const T = 2.2;
    top.setAttribute("d", poly(a.map(([x, y]) => P(x, y, T)).concat(b.slice().reverse().map(([x, y]) => P(x, y, T)))));
    side.setAttribute("d", poly(b.map(([x, y]) => P(x, y, 0)).concat(b.slice().reverse().map(([x, y]) => P(x, y, T)))));
    XS.forEach((x, k) => {
      const y = yAt(x), [r, i] = rings(x - 6, y - 15, x + 6, y - 5, 3.5, 1.4);
      put(bodies[k], prism(P, front, r, i, 0, 7));
      // the beak: a curved neck from the body over the batten, its tip down onto it
      const pts = [], ring = rrect(-1.6, -1.6, 1.6, 1.6, 0.8, 2);
      for (const [yy, zz] of [[y - 9, 6], [y - 5, 10], [y - 0.5, 9.5], [y + 0.5, 4.5]]) for (const q of ring) pts.push(P(x + q.u, yy + q.v * 0.3, zz + q.v));
      beaks[k].setAttribute("d", poly(hull(pts)));
    });
  }

  const B = register(stage, (dt) => { const m1 = stepS(cx, dt), m2 = stepS(bb, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      cx.t = clamp(over[0], -L + 10, L - 10);
      bb.t = clamp(over[1], -maxB, maxB);
      let bd = Infinity;
      XS.forEach((x, k) => { const d = Math.abs(x - cx.t); if (d < bd) { bd = d; near = k; } });
    } else { cx.t = REST[0]; bb.t = REST[1]; near = -1; }
    const mark = near < 0 ? 2 : near;
    beaks.forEach((bk, k) => bk.classList.toggle("hi", k === mark));
    bodies.forEach((s, k) => s.sil.classList.toggle("hi", k === mark));
    read.textContent = over ? `${Math.round(Math.abs(bb.t) * 1.5)} cm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 104 || Math.abs(y) > 52 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { maxB = 22 * v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "loftingbatten",
  means: "A lofting batten held by lead ducks: it bows towards the pointer at the nearest duck, and the ducks ride with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[232, 184], [150, 150], [290, 170], null],
  mount,
});
