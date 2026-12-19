/**
 * Heated propagator: a heated base tray with a thermostat dial, a grid of
 * cells on top with seedlings in some, under a clear tapered lid with two
 * sliding vents. The pointer pulls the lid: it lifts off the tray and
 * slides toward the pointer, showing the seedlings, and the lid's edge is
 * bright. At rest the lid sits ajar, one vent bright. The slider is the
 * lift.
 *
 * The pattern: one part following the pointer (springs on x, y and z);
 * the lid is clear, so it is drawn without fill.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 32, BY = 22, BZ = 10, LH = 17, REST = [3, -2, 2.5];
const SEED = [[-24, -11], [-8, -11], [8, 3.5], [-24, 11], [24, -11], [8, 11]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-BX - 12, -BY - 12, 0], [BX + 12, BY + 12, 0], [BX + 12, -BY - 12, 0], [-BX - 12, BY + 12, 0], [0, -10, BZ + 20 + LH], [0, 10, BZ + 20 + LH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base: a heated tray, the dial on its front, a cell grid on top
  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.6);
  const base = solid(g);
  put(base, prism(P, front, br, bi, 0, BZ));
  const dial = [];
  for (let k = 0; k < 18; k++) { const t = (k / 18) * Math.PI * 2; dial.push(P(BX - 9 + 2.8 * Math.cos(t), BY, 5 + 2.8 * Math.sin(t))); }
  let grid = poly(dial) + seg(P(BX - 9, BY, 5), P(BX - 9 + 1.8, BY, 6.6));
  for (const x of [-16, 0, 16]) grid += seg(P(x, -BY + 3, BZ), P(x, BY - 3, BZ));
  for (const y of [-7.3, 7.3]) grid += seg(P(-BX + 3, y, BZ), P(BX - 3, y, BZ));
  mk("path", { class: "nf lo", d: grid }, base.g);

  // seedlings: a stem and two leaves, back to front
  SEED.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y]) => {
    const grp = mk("g", {}, g);
    mk("path", { class: "nf lo", d: seg(P(x, y, BZ), P(x, y, BZ + 4)) }, grp);
    for (const s of [-1, 1]) {
      const leaf = [];
      for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; leaf.push(P(x + s * (2.3 + 2.3 * Math.cos(t)), y + 1.3 * Math.sin(t), BZ + 4 + s * 0.3 + 1.2 * (1 + Math.cos(t)))); }
      mk("path", { d: poly(leaf) }, grp);
    }
  });

  // the lid: clear, a skirt and a tapered hood, two vents on the top
  const lid = mk("g", {}, g);
  const lsil = mk("path", { class: "sil nf" }, lid), lcr = mk("path", { class: "nf lo" }, lid);
  const vents = [-12, 12].map(() => mk("path", { class: "nf" }, lid));
  const foot = rrect(-BX - 1, -BY - 1, BX + 1, BY + 1, 6, 12), top = rrect(-BX + 6, -BY + 6, BX - 6, BY - 6, 5, 12);
  const sp = REST.map((v) => spring(v));
  let last = "";
  function draw(ox, oy, z) {
    const key = [ox, oy, z].join();
    if (key === last) return;
    last = key;
    const sh = (r) => r.map((q) => ({ ...q, u: q.u + ox, v: q.v + oy }));
    const z0 = BZ + z, f = sh(foot), t = sh(top);
    lsil.setAttribute("d", poly(hull(ringAt(P, f, z0).concat(ringAt(P, f, z0 + 3), ringAt(P, t, z0 + LH)))));
    lcr.setAttribute("d", open(ringAt(P, run(f, front), z0 + 3)) + poly(ringAt(P, sh(rrect(-BX + 7.5, -BY + 7.5, BX - 7.5, BY - 7.5, 3.5, 8)), z0 + LH)));
    [-12, 12].forEach((vx, k) => {
      const ring = sh(rrect(vx - 6, -4, vx + 6, 4, 2, 4));
      vents[k].setAttribute("d", poly(ringAt(P, ring, z0 + LH)) + seg(P(vx + ox - 2, oy - 4, z0 + LH), P(vx + ox - 2, oy + 4, z0 + LH)) + seg(P(vx + ox + 2, oy - 4, z0 + LH), P(vx + ox + 2, oy + 4, z0 + LH)));
    });
  }

  const B = register(stage, (dt) => { let m = false; for (const s of sp) if (stepS(s, dt)) m = true; draw(sp[0].x, sp[1].x, sp[2].x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over === null ? REST : [clamp(over[0] * 0.3, -10, 10) * amp, clamp(over[1] * 0.3, -10, 10) * amp, 20 * amp];
    sp.forEach((s, k) => { s.t = t[k]; });
    lsil.classList.toggle("hi", over !== null);
    vents[1].classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(24 - t[2] * 0.3) + " °C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x) > 110 || Math.abs(y) > 110 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(...REST);
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "propagator",
  means: "A heated seed propagator: its clear vented lid lifts off the tray and slides toward the pointer, showing the seedlings.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[179, 117], [200, 69], [221, 265], null],
  mount,
});
