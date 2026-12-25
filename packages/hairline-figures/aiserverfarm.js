/**
 * AI data centre: a long hall with a stepped roof, three round cooling units
 * on top with fan rings, a door at the end, and six server racks set into its
 * long front wall. The pointer picks a rack by where it stands: it slides out
 * of the wall, its neighbours ease out after it. At rest one rack is pulled
 * half out, bright.
 */
const { Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const N = 6, STEP = 15, X0 = 8, RW = 11, HZ = 34, RH = 26, OUT = 16, FAV = 3, Y1 = 40;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-4, -4, 0], [112, Y1 + OUT + 4, 0], [112, -4, 0], [-4, Y1 + OUT, 0], [0, 0, HZ + 18], [100, 0, HZ + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, ri, ii, z0, z1)); return s; };

  box(g, -4, -4, 112, Y1 + 8, 0, 3, 4, 1.2);
  const hall = box(g, 0, 0, 104, Y1, 3, HZ, 3, 1);
  // the door on the near end, a louvre strip along the top of the long wall
  let d = seg(P(104, 14, 3), P(104, 14, 20)) + seg(P(104, 14, 20), P(104, 26, 20)) + seg(P(104, 26, 20), P(104, 26, 3));
  for (let i = 0; i < 3; i++) d += seg(P(104, 6, 24 + i * 3), P(104, 34, 24 + i * 3));
  mk("path", { class: "nf lo", d }, hall.g);
  box(g, 4, 4, 100, Y1 - 4, HZ, HZ + 3, 3, 1);
  // cooling units on the roof
  for (let k = 0; k < 3; k++) {
    const cx = 22 + k * 30, cy = 18, ring = circ(9, 20).map((s) => ({ ...s, u: s.u + cx, v: s.v + cy })), inner = circ(7.6, 20).map((s) => ({ ...s, u: s.u + cx, v: s.v + cy }));
    const u = solid(g); put(u, prism(P, front, ring, inner, HZ + 3, HZ + 12));
    const fan = circ(5, 16).map((s) => ({ ...s, u: s.u + cx, v: s.v + cy }));
    mk("path", { class: "nf lo", d: poly(ringAt(P, fan, HZ + 12)) + seg(P(cx - 5, cy, HZ + 12), P(cx + 5, cy, HZ + 12)) + seg(P(cx, cy - 5, HZ + 12), P(cx, cy + 5, HZ + 12)) }, u.g);
  }
  // racks in the long front wall
  const racks = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), det = mk("path", { class: "nf lo" }, el.g), led = mk("circle", { class: "dot off", r: 1.3 }, el.g);
    racks.push({ k, x: X0 + k * STEP, el, det, led, y: tween(k === FAV ? 8 : 1), last: NaN });
  }
  function draw(r, y) {
    if (y === r.last) return; r.last = y;
    const [ri, ii] = rings(r.x, Y1 - 14 + y, r.x + RW, Y1 + y, 1.4, 0.6);
    put(r.el, prism(P, front, ri, ii, 5, 5 + RH));
    let s = "";
    for (let i = 1; i < 6; i++) s += seg(P(r.x + 1.5, Y1 + y, 5 + i * 4.2), P(r.x + RW - 1.5, Y1 + y, 5 + i * 4.2));
    r.det.setAttribute("d", s);
    const [lx, ly] = P(r.x + RW - 2.5, Y1 + y, 5 + RH - 2); r.led.setAttribute("cx", lx); r.led.setAttribute("cy", ly);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    racks.forEach((r) => { draw(r, tval(r.y, now)); if (!tdone(r.y, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => P(r.x + RW / 2, Y1, 5 + RH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const dd = Math.abs(k - a), y = a < 0 ? (k === FAV ? 8 : 1) : dd === 0 ? OUT : dd === 1 ? 6 : 2;
      tset(r.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      r.el.sil.classList.toggle("hi", on); r.led.setAttribute("class", on ? "dot" : "dot off");
    });
    read.textContent = a < 0 ? "rest" : "rack " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiserverfarm",
  means: "A data-centre hall with cooling units on the roof: the rack under the pointer slides out of the wall, its neighbours ease after it.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[133, 164], [179, 187], [225, 211], null],
  mount,
});
