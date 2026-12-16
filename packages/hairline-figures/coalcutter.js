/**
 * Coal cutter: a low longwall cutting machine, a long rounded body with its
 * motor hump and haulage drum on top, and the flat cutting jib at its nose,
 * a rounded bar ringed with picks around its chain. The pointer is where to
 * cut: the jib swings out on its pivot toward it. At rest the jib stands a
 * little out to the near side, bright. The slider is how stiffly it swings.
 *
 * The pattern: a continuous aim on a spring (an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, rrect, circ, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 56, HW = 6.5, PX = -3, MAX = 65, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  const ext = [[-46, -14, 0], [-46, 14, 0], [PX + L + 6, 0, 0], [-46, -14, 22]];
  for (const a of [-MAX, MAX]) ext.push([PX + (L + 6) * Math.cos((a * Math.PI) / 180), (L + 6) * Math.sin((a * Math.PI) / 180), 0]);
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const jibG = mk("g", {}, g), jib = solid(jibG), picks = mk("path", { class: "nf" }, jibG);
  jib.sil.classList.add("hi");
  const bodyG = mk("g", {}, g);
  const [br, bi] = rings(-46, -13, 0, 13, 5, 1.4);
  put(solid(bodyG), prism(P, front, br, bi, 0, 13));
  const [mr, mi] = rings(-42, -8, -18, 8, 7.5, 1.5);
  put(solid(bodyG), prism(P, front, mr, mi, 13, 21));
  mk("path", { class: "nf lo", d: [-36, -30, -24].map((x) => seg(P(x, -8, 21), P(x, 8, 21))).join("") }, bodyG);
  const at = (ring) => ring.map((q) => ({ ...q, u: q.u - 9 }));
  put(solid(bodyG), prism(P, front, at(circ(5.5, 20)), at(circ(4, 20)), 13, 19));
  // handles at the tail
  mk("path", { class: "nf", d: seg(P(-46, -6, 10), P(-52, -6, 18)) + seg(P(-46, 6, 10), P(-52, 6, 18)) + seg(P(-52, -6, 18), P(-52, 6, 18)) }, bodyG);

  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, behind = null;
  const outline = rrect(0, -HW, L, HW, HW, 6), inner = rrect(1.6, -HW + 1.6, L - 1.6, HW - 1.6, HW - 1.6, 6);

  function draw() {
    const a = ang.x;
    if (a === last) return;
    last = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    const rot = (ring) => ring.map((q) => ({ u: PX + q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(jib, prism(P, front, rot(outline), rot(inner), 3, 7));
    let d = "";
    const o = rot(outline);
    for (let i = 0; i < o.length; i += 1) {
      const q = o[i];
      if (q.u * c + q.v * s - PX * c < 4) continue;
      d += seg(P(q.u, q.v, 5), P(q.u + q.nu * 3.6, q.v + q.nv * 3.6, 5));
    }
    picks.setAttribute("d", d);
    const b = a < 0;
    if (b !== behind) { behind = b; if (b) g.insertBefore(jibG, bodyG); else g.appendChild(jibG); }
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    ang.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : Math.round(t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - PX, r = Math.hypot(dx, y);
      aim(r > 110 || x < -60 || dx < 2 ? null : clamp((Math.atan2(y, dx) * 180) / Math.PI, -MAX, MAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "coalcutter",
  means: "A longwall coal cutter: its pick-ringed cutting jib swings out on its pivot toward where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[316, 190], [112, 254], [250, 250], null],
  mount,
});
