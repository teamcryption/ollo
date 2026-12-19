/**
 * Tea roller: a round rolling table on a short pedestal, its top cut with
 * radial ridges, and a rolling drum on a crank arm from a centre axle that
 * circles over the ridges. The pointer on the table sets the speed: nearer
 * the rim, faster. The drum spins up to it on a spring, and coasts to a stop
 * when the pointer leaves. At rest the drum is parked at the back left,
 * bright. The slider scales the speed.
 *
 * The pattern: a continuous speed (terrain's spring, on a rate); the hit is on
 * the table's top plane, which never moves. The drum and the axle swap paint
 * order as the drum passes behind the axle.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RT = 48, TZ0 = 8, TZ = 14, RO = 23, RD = 15, DZ = 30, AZ = 36, TH0 = 3.6;

const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0], [-RO - RD, -RO - RD, AZ + 3], [RO + RD, -RO - RD, AZ + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // pedestal and table top, the ridges cut into it
  put(solid(g), prism(P, front, circ(20, 48), circ(18.8, 48), 0, TZ0));
  put(solid(g), prism(P, front, circ(RT, 80), circ(RT - 2, 80), TZ0, TZ));
  let ridges = "";
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    ridges += seg(P(9 * c, 9 * s, TZ), P((RT - 5) * c, (RT - 5) * s, TZ));
  }
  mk("path", { class: "nf lo", d: ridges }, g);

  // the axle, and the drum with its peg and crank arm, as two groups
  const axG = mk("g", {}, g), axle = solid(axG);
  put(axle, prism(P, front, circ(3, 24), circ(2.2, 24), TZ, AZ + 3));
  const drG = mk("g", {}, g), drum = solid(drG), peg = solid(drG), arm = mk("path", { class: "sil" }, drG);
  drum.sil.classList.add("hi");
  let last = NaN, behind = null;
  function draw(th) {
    const tr = Math.round(th * 1000) / 1000;
    if (tr === last) return;
    last = tr;
    const cx = RO * Math.cos(tr), cy = RO * Math.sin(tr);
    put(drum, prism(P, front, at(circ(RD, 48), cx, cy), at(circ(RD - 1.6, 48), cx, cy), TZ + 1, DZ));
    put(peg, prism(P, front, at(circ(2.4, 20), cx, cy), at(circ(1.6, 20), cx, cy), DZ, AZ));
    const ends = [];
    for (const [x, y] of [[0, 0], [cx, cy]]) for (const z of [AZ, AZ + 2.6]) ends.push(...ringAt(P, at(circ(2.6, 16), x, y), z));
    arm.setAttribute("d", poly(hull(ends)));
    const b = cx + cy < 0;
    if (b !== behind) { behind = b; if (b) axG.before(drG); else drG.before(axG); }
  }

  const rpm = spring(0);
  let th = TH0, over = false;
  const B = register(stage, (dt) => {
    const m = stepS(rpm, dt);
    th += (rpm.x / 60) * Math.PI * 2 * dt;
    draw(th);
    return m || Math.abs(rpm.x) > 0.05;
  });
  bag.add(B.unregister);
  draw(th);

  function set(r) {
    over = r != null;
    rpm.t = over ? Math.round((14 + 34 * Math.min(1, r / RT)) * gain) : 0;
    read.textContent = over ? rpm.t + " rpm" : "rest";
    B.wake();
  }
  let lastR = null;
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, TZ), r = Math.hypot(x, y);
      lastR = r <= RT + 4 ? r : null;
      set(lastR);
    },
    leave: () => { lastR = null; set(null); },
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = v; set(lastR); }, destroy: bag.dispose };
}

hairline({
  name: "tearoller",
  means: "A tea roller: the drum circles over the ridged table, faster the nearer the pointer is to the rim, and coasts to a stop.",
  rules: [1, 3, 5, 7, 8],
  range: [0.5, 1, 1.5],
  tour: [[200, 228], [289, 216], [200, 180], null],
  mount,
});
