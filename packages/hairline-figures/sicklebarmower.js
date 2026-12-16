/**
 * Sickle bar mower: a long finger bar with a row of pointed guards, a knife of
 * triangular sections riding over them, a skid shoe at each end and a crank
 * wheel on a gearbox driving the knife through a pitman arm. The pointer is
 * where along the bar the cut is: the crank turns and the knife slides toward
 * it, one stroke from end to end. At rest the crank is half turned, its wheel
 * bright. The slider is the knife's stroke.
 *
 * The pattern: one continuous value (a spring on the crank angle); the hit is
 * on the ground plane, read along the bar, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ROT = -0.44, N = 10, PITCH = 12, LEN = 120, CR = [-8, -27], REST = 2.1;
const co = Math.cos(ROT), si = Math.sin(ROT);
const W = (u, v) => [u * co - v * si, u * si + v * co];
const loc = (x, y) => [x * co + y * si, -x * si + y * co];
const ringW = (r) => r.map((q) => { const [u, v] = W(q.u, q.v), [nu, nv] = W(q.nu, q.nv); return { u, v, nu, nv }; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stroke = 6 * value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[...W(-20, -38), 0], [...W(136, -10), 0], [...W(136, 18), 14], [...W(-14, 14), 0], [...W(-8, -27), 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const PW = (u, v, z) => { const [x, y] = W(u, v); return P(x, y, z); };
  const g = mk("g", {}, svg);
  const box = (u0, v0, u1, v1, r, b, z0, z1, parent = g) => { const [ring, inner] = rings(u0, v0, u1, v1, r, b); const s = solid(parent); put(s, prism(P, front, ringW(ring), ringW(inner), z0, z1)); return s; };

  box(-20, -36, 4, -18, 4, 1.2, 0, 8);
  const wheel = solid(g);
  put(wheel, prism(P, front, circ(8, 40).map((q) => { const [u, v] = W(q.u + CR[0], q.v + CR[1]); const [nu, nv] = W(q.nu, q.nv); return { u, v, nu, nv }; }), null, 8, 10.5));
  box(-14, -8, 2, 12, 5, 1.2, 0, 3.4);
  box(0, -4, LEN, 4, 2, 0.8, 0, 2.6);
  let guards = "";
  for (let i = 0; i < N; i++) {
    const uc = 6 + i * PITCH;
    guards += poly(fillet([PW(uc - 3.2, 3, 2.6), PW(uc - 1.3, 15, 2.6), PW(uc, 17, 2.6), PW(uc + 1.3, 15, 2.6), PW(uc + 3.2, 3, 2.6)], [0.8, 1, 1, 1, 0.8]));
  }
  mk("path", { d: guards }, g);
  const knife = mk("path", { class: "sil" }, g);
  const kgrp = mk("g", {}, g), kback = solid(kgrp), khead = solid(kgrp);
  const arm = mk("path", { class: "sil" }, g), pin = mk("path", {}, g);
  box(LEN - 2, -6, LEN + 14, 12, 6, 1.4, 0, 5);
  mk("path", { d: poly(fillet([PW(LEN + 13, -4, 5), PW(LEN + 13, -4, 15), PW(LEN + 13, 12, 9), PW(LEN + 13, 12, 5)], [1, 2, 2, 1])) }, g);

  const sp = spring(REST);
  let drawn = NaN, over = null;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 1e-4) return;
    drawn = th;
    const o = stroke * Math.cos(th);
    let d = "";
    for (let i = 0; i < N; i++) {
      const uc = 6 + i * PITCH + o;
      d += poly(fillet([PW(uc - 5.6, -1, 3.4), PW(uc - 1.2, 11, 3.4), PW(uc + 1.2, 11, 3.4), PW(uc + 5.6, -1, 3.4)], [0.6, 0.8, 0.8, 0.6]));
    }
    knife.setAttribute("d", d);
    const kb = rings(o - 4, -3, o + LEN - 4, -0.6, 1, 0.4), kh = rings(o - 9, -5, o - 2, 1, 2, 0.8);
    put(kback, prism(P, front, ringW(kb[0]), ringW(kb[1]), 3.4, 4.6));
    put(khead, prism(P, front, ringW(kh[0]), ringW(kh[1]), 3.4, 7));
    const pu = CR[0] + stroke * Math.cos(th), pv = CR[1] + stroke * Math.sin(th);
    const a = PW(pu, pv, 11), b = PW(o - 5.5, -2, 7), w = 2.6, pts = [];
    for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; pts.push([a[0] + w * Math.cos(t), a[1] + w * Math.sin(t)], [b[0] + w * Math.cos(t), b[1] + w * Math.sin(t)]); }
    arm.setAttribute("d", poly(hull(pts)));
    pin.setAttribute("d", poly(circ(1.6, 16).map((q) => PW(pu + q.u, pv + q.v, 11.2))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const f = over === null ? null : clamp(over / LEN, 0, 1);
    sp.t = f === null ? REST : Math.PI * f;
    wheel.sil.classList.toggle("hi", f === null);
    knife.classList.toggle("hi", f !== null);
    kback.sil.classList.toggle("hi", f !== null);
    read.textContent = f === null ? "rest" : `${Math.round(500 + 500 * f)}/min`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), [u, v] = loc(x, y);
      over = u > -30 && u < LEN + 30 && v > -50 && v < 40 ? u : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { stroke = 6 * v; drawn = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "sicklebarmower",
  means: "A sickle bar mower: the crank turns and the knife slides along the guards toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[120, 190], [263, 221], [345, 235], null],
  mount,
});
