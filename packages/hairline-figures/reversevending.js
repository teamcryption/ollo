/**
 * Reverse vending: a tall bottle-return machine with a screen, a round
 * collar for the bottle and a row of counter lights under it. The pointer on
 * the machine feeds the waiting bottle into the collar, and once it is in,
 * the counter ticks one light on. Leaving draws the next bottle up to the
 * mouth. At rest a bottle waits in the collar, bright. The slider is how far
 * the bottle goes in.
 *
 * The pattern: one item travelling into a slot (insert).
 */
const {
  Cam, clamp, fit, facing, fillet, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, place, put, register, solid,
} = HL;

const D = 34, W = 48, H = 92, SY = 24, SZ = 54, SR = 9, CX = D + 2.5, OUT = -2, N = 6;
// the bottle along its axis: [station from the cap, radius]
const PROF = [[0, 2.6], [2.5, 2.6], [3, 2.1], [8, 2.1], [14, 5.6], [31, 5.6]];
const rAt = (s) => { for (let i = 1; i < PROF.length; i++) if (s <= PROF[i][0]) { const [s0, r0] = PROF[i - 1], [s1, r1] = PROF[i]; return r0 + (r1 - r0) * (s - s0) / (s1 - s0); } return PROF[PROF.length - 1][1]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-2, -2, 0], [D + 2, W + 2, 0], [D + 2, -2, 0], [-2, W + 2, 0], [0, 0, H], [0, W, H], [CX + OUT + 31, SY, SZ + 6], [CX + OUT + 31, SY, SZ - 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-2, -2, D + 2, W + 2, 4, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const [br, bi] = rings(0, 0, D, W, 6, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 4, H));
  // on the face: the screen, the return hatch, the collar's seat
  const face = (pts, r) => poly(fillet(pts, pts.map(() => r)).map(([y, z]) => P(D, y, z)));
  mk("path", { class: "nf lo", d: face([[10, 68], [38, 68], [38, 84], [10, 84]], 2) + face([[12, 12], [36, 12], [36, 26], [12, 26]], 2) + seg(P(D, 20, 23), P(D, 28, 23)) }, body.g);
  // the collar: a short ring standing out of the face
  const ring = (r, x, n = 32) => { const o = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o.push([x, SY + r * Math.cos(a), SZ + r * Math.sin(a)]); } return o; };
  mk("path", { class: "sil", d: poly(hull(ring(SR, D).concat(ring(SR, CX)).map((p) => P(...p)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(SR - 2, CX).map((p) => P(...p))) }, g);
  // the counter: a row of lights under the collar
  const dots = [];
  for (let k = 0; k < N; k++) { const c = mk("circle", { r: 1.8, class: "dot off" }, g); place(c, P(D, 14 + k * 4, 40)); dots.push(c); }

  const bot = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, bot), cr = mk("path", { class: "nf lo" }, bot);
  const view = [0, 0.61, 0.5];
  function draw(off) {
    const st = [];
    for (const [s] of PROF) if (CX + off + s >= CX) st.push(s);
    if (off < 0) st.unshift(-off);
    const pts = [];
    for (const s of st) for (const p of ring(rAt(s), CX + off + s, 20)) pts.push(P(...p));
    sil.setAttribute("d", poly(hull(pts)));
    let d = "";
    for (const s of [17, 27]) {
      if (CX + off + s < CX + 1) continue;
      const arc = ring(5.6, CX + off + s, 32).filter((p) => (p[1] - SY) * view[1] + (p[2] - SZ) * view[2] > 0);
      if (arc.length > 1) d += "M" + arc.map((p) => P(...p).join(",")).join("L");
    }
    cr.setAttribute("d", d);
  }

  const tw = tween(OUT);
  let last = NaN, count = 0, shown = 0;
  const B = register(stage, (_dt, now) => {
    const v = tval(tw, now);
    if (v !== last) { last = v; draw(v); }
    const done = tdone(tw, now);
    if (done && shown !== count && tw.to !== OUT) { shown = count; dots.forEach((c, k) => c.setAttribute("class", k < ((count - 1) % N) + 1 ? "dot m" : "dot off")); }
    return !done;
  });
  bag.add(B.unregister);

  let on = null;
  function feed(p) {
    let hit = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], SZ); hit = x > -10 && x < D + 34 && y > -12 && y < W + 12; }
    if (hit === on) return;
    on = hit;
    const now = performance.now();
    if (hit) count++;
    tset(tw, hit ? OUT - depth : OUT, now, 0);
    read.textContent = hit ? String(count).padStart(2, "0") : "rest";
    B.wake();
  }
  feed(null);
  bag.add(pointer(stage, { move: feed, leave: () => feed(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "reversevending",
  means: "A bottle-return machine: the pointer feeds the waiting bottle into its round collar, and a counter light ticks on.",
  rules: [1, 4, 5, 8],
  range: [12, 20, 24],
  tour: [[235, 155], [262, 190], [210, 140], null],
  mount,
});
