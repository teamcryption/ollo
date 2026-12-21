/**
 * Secure fence: a perimeter run of seven posts with mesh panels, outriggers
 * and two wires, a sensor beacon on every post. The pointer picks the post
 * nearest it on screen: its beacon rises bright and the beacons beside it
 * rise less, staggered out from it. At rest the third beacon is up. The
 * slider is the stagger.
 */
const {
  Cam, fit, facing, prism, proj, rings, circ, seg, poly, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, SP = 24, PH = 44, X1 = (N - 1) * SP, REST = 2, UP = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-10, -12, -4], [X1 + 10, 14, -4], [X1 + 10, -12, -4], [-10, 14, -4], [0, -7, PH + 18], [X1, -7, PH + 18], [0, 30, 0], [X1, 30, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const el = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  box(-10, -12, X1 + 10, 30, -4, 0, 4, 1.6);
  const curb = mk("path", { class: "nf lo" }, g);
  curb.setAttribute("d", seg(P(-6, 8, 0), P(X1 + 6, 8, 0)));
  // wires on the outriggers, behind everything at the fence line
  const wires = mk("path", { class: "nf lo" }, g);
  wires.setAttribute("d", seg(P(0, -5, PH + 5), P(X1, -5, PH + 5)) + seg(P(0, -8, PH + 8), P(X1, -8, PH + 8)));
  const posts = [];
  for (let k = 0; k < N; k++) {
    const x = k * SP;
    box(x - 3, -3, x + 3, 3, 0, 3, 1, 0.5);
    box(x - 1.8, -1.8, x + 1.8, 1.8, 3, PH, 0.9, 0.4);
    const arm = mk("path", { class: "nf" }, g);
    arm.setAttribute("d", seg(P(x, -1, PH - 3), P(x, -9, PH + 9)));
    const bc = solid(g);
    posts.push({ k, x, bc, z: tween(k === REST ? UP * 0.7 : 0), last: "" });
    if (k < N - 1) {
      box(x + 1.8, -0.5, x + SP - 1.8, 0.5, 4, PH - 4, 0.4, 0.2);
      const mesh = mk("path", { class: "nf lo" }, g);
      let d = "";
      for (let j = 0; j <= 4; j++) {
        const u = x + 2 + j * (SP - 4) / 4;
        d += seg(P(u, 0.5, 5), P(Math.min(x + SP - 2, u + 10), 0.5, PH - 5)) + seg(P(u, 0.5, 5), P(Math.max(x + 2, u - 10), 0.5, PH - 5));
      }
      mesh.setAttribute("d", d);
    }
  }
  const beamG = mk("g", {}, g);
  for (const p of posts) p.beam = mk("path", { class: "nf dash" }, beamG);
  function draw(p, z) {
    const key = z.toFixed(2);
    if (key === p.last) return;
    p.last = key;
    put(p.bc, prism(P, front, circ(2.8, 20), circ(2, 20), PH, PH + 4 + z));
    const f = z / UP, top = P(p.x, 2.8, PH + 2 + z);
    p.beam.setAttribute("d", f < 0.3 ? "" : [-1, 0, 1].map((s) => seg(top, P(p.x + s * 14 * f, 4 + 22 * f, 0))).join(""));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of posts) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = posts.map((p) => P(p.x, 0, PH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    posts.forEach((p, k) => {
      const d = Math.abs(k - a);
      const z = a < 0 ? (k === REST ? UP * 0.7 : 0) : d === 0 ? UP : d === 1 ? 6 : d === 2 ? 2 : 0;
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.bc.sil.classList.toggle("hi", k === (a < 0 ? REST : a));
    });
    read.textContent = a < 0 ? "rest" : `${(a + 1) * 3} m`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "securefence",
  means: "A perimeter fence of mesh panels and wired posts: the sensor beacon nearest the pointer rises bright, its neighbours rise less.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[140, 105], [206, 130], [280, 165], null],
  mount,
});
