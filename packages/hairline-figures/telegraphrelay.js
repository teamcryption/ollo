/**
 * Telegraph relay: a base with a hinge post at the back, two coil bobbins
 * standing in a line and a flat iron armature hinged on the post, lying
 * over the coils' pole caps. The pointer on the relay energises it: the
 * armature snaps down onto the magnet and is bright, the gap closing in the
 * read-out. At rest the armature is held up by its spring and the near pole
 * cap is bright. The slider is how far the armature opens.
 *
 * The pattern: a discrete change on the 700ms tween; the hit is on the base.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 5, CH = 22, CX = 11, PX = -30, LEN = 60, AW = 19, AT = 3.2, ZB = BZ + CH + 0.4;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-44, -26, 0], [42, 26, 0], [42, -26, 0], [-44, 26, 0], [PX + LEN, 0, ZB + 15 + AT], [PX, 0, ZB + AT]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-44, -26, 42, 26, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const [pr, pi] = rings(PX - 5, -7, PX + 5, 7, 2.5, 1);
  put(solid(g), prism(P, front, pr, pi, BZ, ZB));
  for (const x of [-28, -16]) put(solid(g), prism(P, front, disc(x, 18, 3.2, 20), disc(x, 18, 2, 20), BZ, BZ + 2.2));
  let cap = null;
  for (const x of [2, 20]) {
    put(solid(g), prism(P, front, disc(x, 0, 8), disc(x, 0, 6.6), BZ, BZ + 2));
    put(solid(g), prism(P, front, disc(x, 0, 6.4), disc(x, 0, 5), BZ + 2, BZ + CH - 2));
    cap = solid(g);
    put(cap, prism(P, front, disc(x, 0, 8), disc(x, 0, 6.6), BZ + CH - 2, BZ + CH));
  }
  const arm = solid(g);
  const ring = rrect(-4, -AW / 2, LEN, AW / 2, 3, 4), inner = rrect(-2.8, -AW / 2 + 1.2, LEN - 1.2, AW / 2 - 1.2, 1.8, 4);

  const open01 = tween(1);
  let last = NaN, act = false;
  function draw(o) {
    if (o === last) return;
    last = o;
    const th = Math.atan2(lift * o, LEN - 4), c = Math.cos(th), s = Math.sin(th);
    const W = (q, w) => P(PX + q.u * c - w * s, q.v, ZB + q.u * s + w * c);
    const sil = hull(ring.map((q) => W(q, 0)).concat(ring.map((q) => W(q, AT))));
    arm.sil.setAttribute("d", poly(sil));
    arm.cr.setAttribute("d", open(run(inner, front).map((q) => W(q, AT))));
    if (act) read.textContent = (0.1 + (CX - PX) * Math.sin(th) * 0.4).toFixed(1) + " mm";
  }

  const B = register(stage, (_dt, now) => { draw(tval(open01, now)); return !tdone(open01, now); });
  bag.add(B.unregister);

  function setAct(a) {
    if (a === act) return;
    act = a;
    tset(open01, a ? 0 : 1, performance.now(), 0);
    arm.sil.classList.toggle("hi", a);
    cap.sil.classList.toggle("hi", !a);
    if (!a) read.textContent = "rest";
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], BZ); setAct(x > -50 && x < 48 && Math.abs(y) < 32); },
    leave: () => setAct(false),
  }));
  bag.add(() => svg.replaceChildren());
  act = true;
  setAct(false);
  return { set: (v) => { lift = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "telegraphrelay",
  means: "A telegraph relay: with the pointer on it the coils pull the hinged iron armature down onto the magnet, closing the gap.",
  rules: [1, 3, 5, 8],
  range: [4, 9, 14],
  tour: [[239, 144], [145, 166], [286, 189], null],
  mount,
});
