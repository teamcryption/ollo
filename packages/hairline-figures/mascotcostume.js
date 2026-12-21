/**
 * Brand mascot: a bear costume standing on a round stage block with a step
 * at its front. Big feet, short legs, a pear-shaped body with arms at its
 * sides, and an oversized head with round ears, a snout and two eyes. The
 * pointer is the crowd: the head tilts toward it on a spring and dips a
 * little as it goes, a bob. At rest the head sits cocked to one side,
 * bright. The slider is how far the head leans.
 *
 * The pattern: a continuous lean (terrain's spring on one angle), read from
 * the pointer's screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.3, SZ = 14, HZ = 70, HR = 16, REST = -9, MAX = 26;
const disc = (x, y, rr, n = 28) => circ(rr, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const E = [Math.SQRT1_2, -Math.SQRT1_2], F = [Math.SQRT1_2, Math.SQRT1_2];
const at = (s, f) => [E[0] * s + F[0] * f, E[1] * s + F[1] * f];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-42, -42, 0], [42, 42, 0], [42, -42, 0], [-42, 42, 0], [0, 0, HZ + HR + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // stage block and its front step
  put(solid(g), prism(P, front, disc(0, 0, 40, 56), disc(0, 0, 38, 56), 0, SZ));
  const [str, sti] = rings(24, 24, 42, 42, 3, 1);
  put(solid(g), prism(P, front, str, sti, 0, SZ / 2));
  // feet, legs
  for (const s of [-7, 7]) {
    const [x, y] = at(s, 3);
    put(solid(g), prism(P, front, disc(x, y, 5.5, 20), disc(x, y, 4.5, 20), SZ, SZ + 4));
  }
  for (const s of [-5.5, 5.5]) {
    const [x, y] = at(s, 0);
    put(solid(g), prism(P, front, disc(x, y, 3.8, 16), null, SZ + 4, SZ + 14));
  }
  // body: a pear of three rings, and its belly patch
  const body = [[12, SZ + 12], [14.5, SZ + 22], [10, SZ + 40]].flatMap(([r, z]) => ringAt(P, disc(0, 0, r), z));
  mk("path", { class: "sil", d: poly(hull(body)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(0, 0, 13.5), front), SZ + 22)) }, g);
  const [bx, by] = at(0, 12.5);
  mk("ellipse", { class: "lo", cx: P(bx, by, SZ + 24)[0], cy: P(bx, by, SZ + 24)[1], rx: 7 * S, ry: 9 * S }, g);
  // arms, shoulder to paw
  for (const s of [-1, 1]) {
    const [ax, ay] = at(s * 12, 0), [px, py] = at(s * 17, 4);
    mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(ax, ay, 3.8, 16), SZ + 37).concat(ringAt(P, disc(px, py, 4.2, 16), SZ + 20)))) }, g);
  }
  // the head, in a group that tilts about the neck
  const neck = P(0, 0, SZ + 40), hc = P(0, 0, HZ), r = HR * S;
  const head = mk("g", {}, g);
  const E2 = (cx, cy, rx, ry, cls) => mk("ellipse", { class: cls, cx: hc[0] + cx, cy: hc[1] + cy, rx, ry }, head);
  E2(-r * 0.72, -r * 0.72, r * 0.36, r * 0.36, "sil");
  E2(r * 0.72, -r * 0.72, r * 0.36, r * 0.36, "sil");
  E2(-r * 0.72, -r * 0.72, r * 0.18, r * 0.18, "lo");
  E2(r * 0.72, -r * 0.72, r * 0.18, r * 0.18, "lo");
  const skull = E2(0, 0, r, r, "sil");
  E2(0, r * 0.36, r * 0.4, r * 0.3, "lo");
  E2(0, r * 0.24, r * 0.11, r * 0.08, "dot off");
  E2(-r * 0.36, -r * 0.12, r * 0.08, r * 0.08, "dot off");
  E2(r * 0.36, -r * 0.12, r * 0.08, r * 0.08, "dot off");

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const dip = Math.abs(a) * 0.12;
    head.setAttribute("transform", `rotate(${a.toFixed(2)} ${neck[0].toFixed(1)} ${neck[1].toFixed(1)}) translate(0 ${dip.toFixed(2)})`);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const base = P(0, 0, 0);
  let on = false;
  function aim(p) {
    on = !!p;
    const a = p ? clamp((p[0] - hc[0]) / 60, -1, 1) * MAX * amp : REST;
    sp.t = a;
    skull.classList.toggle("hi", true);
    read.textContent = on ? Math.round(Math.abs(a)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(Math.abs(p[0] - hc[0]) < 130 && p[1] > hc[1] - r * 2 && p[1] < base[1] + 70 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "mascotcostume",
  means: "A bear mascot on a stage block: its big head tilts toward the pointer and bobs as it leans.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.15],
  tour: [[246, 88], [150, 100], [270, 140], null],
  mount,
});
