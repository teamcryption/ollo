/**
 * Vaulted hall: two bays of cross vault on six columns, with a paved floor.
 * The vault over each bay is a thin shell resting on ribs. The shell under
 * the pointer lifts clear, so the crossing ribs and their boss show, and the
 * other follows it a little. At rest both are down and one is bright. The
 * slider is how high a shell may lift.
 *
 * The pattern: one of two in a row, a tween each; the hit is the nearest bay
 * by its resting crown, which never moves.
 */
const {
  Cam, circ, facing, fit, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B = 52, N = 2, R = B / 2, ZS = 34, RIB = 3, OFF = 1.2, STAG = 70, REST_HI = 1;
const VX = 0.6124, VZ = 0.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, act = -2;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-8, -8, 0], [N * B + 8, B + 8, 0], [N * B + 8, -8, 0], [-8, B + 8, 0], [R, R, ZS + R + 34], [0, 0, ZS + R + 26]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  box(-8, -8, N * B + 8, B + 8, -5, 0, 3, 1.6);
  let tiles = "";
  for (let x = R; x < N * B; x += R) tiles += seg(P(x, 4, 0), P(x, B - 4, 0));
  tiles += seg(P(4, R, 0), P(N * B - 4, R, 0));
  for (let k = 0; k < N; k++) tiles += poly([[R, 8], [B - 8, R], [R, B - 8], [8, R]].map(([x, y]) => P(k * B + x, y, 0)));
  mk("path", { class: "nf lo", d: tiles }, g);

  const column = (x, y) => {
    box(x - 5, y - 5, x + 5, y + 5, 0, 3, 1, 0.9);
    put(solid(g), prism(P, front, disc(x, y, 3), disc(x, y, 2.3), 3, ZS - 4));
    box(x - 4.6, y - 4.6, x + 4.6, y + 4.6, ZS - 4, ZS, 1, 0.9);
  };
  // a rib: the band between two arcs, standing over the line from a to b
  const rib = (a, b) => {
    const at = (t, r) => P(lerp(a[0], b[0], (1 + Math.cos(t) * r / R) / 2), lerp(a[1], b[1], (1 + Math.cos(t) * r / R) / 2), ZS + Math.sin(t) * r);
    const ts = Array.from({ length: 29 }, (_, i) => Math.PI * i / 28);
    mk("path", { d: poly(ts.map((t) => at(t, R)).concat(ts.slice().reverse().map((t) => at(t, R - RIB)))) }, g);
  };
  for (let k = 0; k <= N; k++) column(k * B, 0);
  for (let k = 0; k < N; k++) rib([k * B, 0], [(k + 1) * B, 0]);
  rib([0, 0], [0, B]);
  // the near columns stand in front of the far arches and under the crossing ribs
  for (let k = 0; k <= N; k++) column(k * B, B);
  for (let k = 0; k < N; k++) {
    const x = k * B;
    rib([x, B], [x + B, 0]);
    rib([x, 0], [x + B, B]);
    put(solid(g), prism(P, front, disc(x + R, R, 4), disc(x + R, R, 3), ZS + R - 5, ZS + R - 0.5));
    rib([x + B, 0], [x + B, B]);
    rib([x, B], [x + B, B]);
  }

  // the shell over one bay: the higher of two crossing barrels, lines hidden where it covers itself
  const arc = (t) => Math.sqrt(Math.max(0, R * R - (t - R) * (t - R)));
  const h = (x, y) => Math.max(arc(x), arc(y));
  const seen = (x, y, z) => {
    let s = 0;
    for (let t = 1.5; t < 90; t += 0.7) {
      const u = x + VX * t, v = y + VX * t;
      if (u > B || v > B || u < 0 || v < 0) break;
      const e = Math.sign(z + VZ * t - h(u, v));
      if (s && e && e !== s) return false;
      s = s || e;
    }
    return true;
  };
  function shell(k) {
    const at = (x, y, z) => P(k * B + x, y, ZS + OFF + z);
    const line = (f, n = 90) => {
      let d = "", run = [];
      for (let i = 0; i <= n; i++) {
        const [x, y] = f(i / n), z = h(x, y);
        if (seen(x, y, z)) run.push(at(x, y, z));
        else { if (run.length > 1) d += open(run); run = []; }
      }
      return d + (run.length > 1 ? open(run) : "");
    };
    const grp = mk("g", {}, g), M = 26;
    let skin = "";
    const step = (i) => R - R * Math.cos(Math.PI * i / M);
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(step(a), step(b), h(step(a), step(b))));
      const area = q.reduce((s, p, n) => s + p[0] * q[(n + 1) % 4][1] - q[(n + 1) % 4][0] * p[1], 0);
      skin += poly(area < 0 ? q.reverse() : q);
    }
    mk("path", { class: "fo", d: skin }, grp);
    const c = R - R * 0.6325; // where a barrel turns away from the camera
    mk("path", { class: "nf lo", d: line((t) => [t * B, t * B]) + line((t) => [t * B, B - t * B]) }, grp);
    const sil = mk("path", { class: "nf sil", d: line((t) => [t * B, B]) + line((t) => [B, t * B]) + line((t) => [t * B, 0]) + line((t) => [0, t * B])
      + line((t) => [t * c, c]) + line((t) => [lerp(B - c, B, t), c]) + line((t) => [c, t * c]) + line((t) => [c, lerp(B - c, B, t)]) }, grp);
    return { grp, sil, z: tween(0), last: NaN };
  }
  const shells = Array.from({ length: N }, (_, k) => shell(k));
  const up = P(0, 0, 1)[1] - P(0, 0, 0)[1];

  const L = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of shells) {
      const z = tval(s.z, now);
      if (z !== s.last) { s.last = z; s.grp.setAttribute("transform", `translate(0 ${(z * up).toFixed(2)})`); }
      if (!tdone(s.z, now)) moving = true;
    }
    return moving;
  });
  bag.add(L.unregister);

  const mids = shells.map((_, k) => P(k * B + R, R, ZS));
  const hit = ([sx, sy]) => {
    const k = Math.abs(mids[0][0] - sx) < Math.abs(mids[1][0] - sx) ? 0 : 1;
    return Math.abs(mids[k][0] - sx) < 90 && Math.abs(mids[k][1] - sy) < 105 ? k : -1;
  };
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now();
    act = a;
    shells.forEach((s, k) => {
      tset(s.z, a < 0 ? 0 : k === a ? max : max * 0.35, now, a < 0 || k === a ? 0 : STAG);
      s.sil.classList.toggle("hi", k === (a < 0 ? REST_HI : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(max * 10) + " cm";
    L.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "archvault",
  means: "Two bays of cross vault on columns: the shell under the pointer lifts off its ribs, and its neighbour follows a little.",
  rules: [1, 2, 3, 5],
  range: [16, 28, 34],
  tour: [[165, 140], [235, 148], [200, 200], null],
  mount,
});
