/**
 * Bulk tape eraser: a squat rounded degausser with its coil plate on top and
 * a power lamp on its face, and a reel of tape held just above the plate.
 * The pointer carries the reel over the eraser on a spring, kept inside the
 * coil's reach; every full circle it makes round the centre is counted. At
 * rest the reel waits off-centre and the power lamp is the bright mark. The
 * slider is how quickly the reel follows.
 *
 * The pattern: a continuous aim (terrain's spring, on a ground point); the
 * hit is on a fixed plane at the reel's height.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const B0 = 28, BH = 15, RZ = BH + 7, RR = 17, REACH = 12, REST = [7, -8];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  const E = REACH + RR;
  fit(C, [[-B0, -B0, 0], [B0, B0, 0], [B0, -B0, 0], [-B0, B0, 0], [-E, -E, RZ + 3], [E, E, RZ + 3], [E, -E, RZ + 3], [-E, E, RZ + 3]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const body = solid(g);
  put(body, prism(P, front, ...rings(-B0, -B0, B0, B0, 11, 2), 0, BH));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 21), BH)) + poly(ringAt(P, disc(0, 0, 9, 28), BH)) }, body.g);
  const lamp = flatDot(body.g, C, 1.7, "dot");
  place(lamp, P(16, B0, BH / 2));

  const reel = solid(g), marks = mk("path", { class: "nf lo" }, reel.g);
  const cfg = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const sx = spring(REST[0], cfg), sy = spring(REST[1], cfg);
  let lx = NaN, ly = NaN;
  function draw() {
    if (sx.x === lx && sy.x === ly) return;
    lx = sx.x; ly = sy.x;
    const x = lx, y = ly;
    put(reel, prism(P, front, disc(x, y, RR), disc(x, y, RR - 1.6), RZ, RZ + 3));
    let d = poly(ringAt(P, disc(x, y, 3.2, 20), RZ + 3)) + poly(ringAt(P, disc(x, y, 7.5, 28), RZ + 3));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4, cx = x + 11.5 * Math.cos(a), cy = y + 11.5 * Math.sin(a);
      d += poly(ringAt(P, disc(cx, cy, 2.6, 16), RZ + 3));
    }
    marks.setAttribute("d", d);
  }
  draw();

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  // the hit: the pointer on the plane of the reel, which never moves
  let on = null, ang = null, turn = 0;
  function move([px, py]) {
    const [x, y] = unproj(C, px, py, RZ);
    const r = Math.hypot(x, y);
    if (r > B0 + 16) return leave();
    const k = r > REACH ? REACH / r : 1;
    sx.t = x * k; sy.t = y * k;
    if (r > 3) {
      const a = Math.atan2(y, x);
      if (ang !== null) { let da = a - ang; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI; turn += da; }
      ang = a;
    }
    setOn(true);
    read.textContent = "×" + Math.floor(Math.abs(turn) / (2 * Math.PI));
    B.wake();
  }
  function leave() {
    sx.t = REST[0]; sy.t = REST[1]; ang = null; turn = 0;
    setOn(false);
    read.textContent = "rest";
    B.wake();
  }
  function setOn(v) {
    if (v === on) return;
    on = v;
    reel.sil.classList.toggle("hi", v);
    lamp.setAttribute("class", v ? "dot m" : "dot");
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bulkeraser",
  means: "A bulk tape eraser: the pointer carries the reel round over the coil, and each full circle it makes is counted.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[172, 150], [200, 128], [228, 150], [200, 185], null],
  mount,
});
