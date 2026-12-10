/**
 * Floor spring: a frameless glass door standing on its floor box, held by a
 * patch fitting at the foot and at the head. The pointer is where the door
 * should point: it swings round the spindle on a spring, and the read-out
 * gives its angle. At rest the door stands ajar and the floor box is bright.
 * The slider is how far the door may open.
 *
 * The pattern: a continuous aim on the ground plane (spotlights).
 */
const {
  Cam, circ, clamp, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 66, H = 100, REST = 28, Z0 = 4;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  const ext = [[-12, -16, 0], [12, 44, 0]];
  for (let a = 90; a <= 210; a += 15) for (const z of [0, Z0 + H + 6]) ext.push([Math.cos(a * Math.PI / 180) * W, Math.sin(a * Math.PI / 180) * W, z]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  /** A plate from a ring in its own (u, v), thick from w0 to w1, placed by map. */
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...map(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-10, -16, 10, 44, 5, 1.6);
  const box = solid(g);
  put(box, prism(P, front, br, bi, 0, 3));
  const spin = solid(g);
  put(spin, prism(P, front, circ(5.5, 24), circ(3.5, 24), 3, 4.2));
  const door = solid(g), foot = solid(g), head = solid(g);
  const ang = spring(REST);
  let last = NaN, tgt = null;

  function draw() {
    const a = Math.round(ang.x * 10) / 10;
    if (a === last) return;
    last = a;
    const c = Math.cos((a + 90) * Math.PI / 180), s = Math.sin((a + 90) * Math.PI / 180);
    const map = (u, v, w) => [c * u - s * w, s * u + c * w, Z0 + v];
    slab(door, map, rrect(0, 0, W, H, 3, 4), rrect(2, 2, W - 2, H - 2, 1.5, 4), -1, 1);
    slab(foot, map, rrect(-3, -2, 24, 12, 3, 4), rrect(-1.5, -0.5, 22.5, 10.5, 1.5, 4), -3.5, 3.5);
    slab(head, map, rrect(-3, H - 12, 24, H + 2, 3, 4), rrect(-1.5, H - 10.5, 22.5, H + 0.5, 1.5, 4), -3.5, 3.5);
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    ang.t = tgt ?? REST;
    box.sil.classList.toggle("hi", tgt === null);
    door.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), d = ((Math.atan2(y, x) * 180 / Math.PI - 90) + 540) % 360 - 180;
      tgt = r < 12 || r > W + 50 || d < -40 || d > max + 50 ? null : clamp(d, 0, max);
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (tgt !== null) { tgt = clamp(tgt, 0, max); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "floorspring",
  means: "A glass door on its floor box: it swings round the spindle to point where the pointer is, and reads out its angle.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 120],
  tour: [[206, 290], [184, 267], [212, 215], null],
  mount,
});
