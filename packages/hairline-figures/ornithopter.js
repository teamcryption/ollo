/**
 * Ornithopter: a flapping-wing flying machine held on a display stand, a
 * slim fuselage with a round cockpit, a fan tail and two broad wings. The
 * pointer is the wind: the nearer it comes, the faster the wings beat. At
 * rest the wings hold still, raised a little, the near wing bright. The
 * slider scales the top beat.
 *
 * The pattern: a continuous rate (a spring on the frequency and one on the
 * stroke); the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 40, REST = 16, AMP = 24, SPAN = 52;
const WING = [[-14, 0], [16, 0], [12, SPAN * 0.6], [3, SPAN], [-8, SPAN * 0.9], [-16, SPAN * 0.4]];
const TAIL = [[-36, -3], [-58, -15], [-66, 0], [-58, 15], [-36, 3]];
const at = (ring, x) => ring.map((q) => ({ ...q, u: q.u + x }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const wingW = (side, th) => WING.map(([x, s]) => [x, side * (6 + s * Math.cos(th)), ZB + 9 + s * Math.sin(th)]);
  const ext = [[-15, -15, 0], [15, 15, 0], [-66, 0, ZB + 5], [40, 0, ZB + 11]];
  for (const th of [REST - AMP, REST + AMP]) ext.push(...wingW(1, rad(th)), ...wingW(-1, rad(th)));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(15, 40), circ(13.4, 40), 0, 3));
  put(solid(g), prism(P, front, circ(1.6, 16), null, 3, ZB + 1));
  const tail = TAIL.map(([x, y]) => P(x, y, ZB + 6));
  mk("path", { class: "sil", d: poly(fillet(tail, [1, 3, 3, 3, 1], 3)) }, g);
  mk("path", { class: "nf lo", d: seg(P(-37, 0, ZB + 6), P(-62, 0, ZB + 6)) }, g);
  const mkWing = () => ({ sil: mk("path", { class: "sil" }, g), rib: mk("path", { class: "nf lo" }, g) });
  const far = mkWing();
  put(solid(g), prism(P, front, ...rings(-38, -6, 30, 6, 5.5, 1.4), ZB, ZB + 10));
  put(solid(g), prism(P, front, at(circ(8.5, 32), 30), at(circ(7, 32), 30), ZB - 1, ZB + 12));
  const near = mkWing();
  far.side = -1; near.side = 1;

  const f = spring(0), amp = spring(0);
  let ph = 0, drawn = NaN, over = false, top = value;
  function drawWing(w, th) {
    const pts = wingW(w.side, th).map((q) => P(...q));
    w.sil.setAttribute("d", poly(fillet(pts, [2, 2, 6, 4, 4, 6], 3)));
    const r = (x0, x1, s) => seg(P(x0, w.side * (6 + s * Math.cos(th)), ZB + 9 + s * Math.sin(th)), P(x1, w.side * (6 + s * Math.cos(th)), ZB + 9 + s * Math.sin(th)));
    w.rib.setAttribute("d", seg(P(14, w.side * 6, ZB + 9), P(4, w.side * (6 + SPAN * 0.96 * Math.cos(th)), ZB + 9 + SPAN * 0.96 * Math.sin(th))) + r(-14, 13, SPAN * 0.3) + r(-15, 11, SPAN * 0.6));
  }
  function draw() {
    const th = rad(REST) + rad(AMP) * amp.x * Math.sin(ph);
    if (Math.abs(th - drawn) < 1e-4) return;
    drawn = th;
    drawWing(far, th); drawWing(near, th);
  }
  const B = register(stage, (dt) => {
    const a = stepS(f, dt), b = stepS(amp, dt);
    ph = (ph + Math.PI * 2 * f.x * dt) % (Math.PI * 2);
    draw();
    return over || a || b || Math.abs(amp.x) > 1e-3;
  });
  bag.add(B.unregister);

  let near01 = 0;
  function retarget() {
    f.t = over ? (0.8 + 3.2 * near01) * top : 0;
    amp.t = over ? 1 : 0;
    near.sil.classList.toggle("hi", true);
    far.sil.classList.toggle("hi", over);
    read.textContent = over ? f.t.toFixed(1) + "Hz" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      over = d < 130;
      near01 = clamp(1 - d / 110, 0, 1);
      retarget();
    },
    leave: () => { over = false; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { top = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ornithopter",
  means: "A flapping-wing flying machine on a stand: the nearer the pointer, the faster its wings beat.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[148, 168], [260, 110], [200, 230], null],
  mount,
});
