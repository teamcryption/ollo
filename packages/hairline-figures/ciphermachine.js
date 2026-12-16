/**
 * Cipher machine: a rotor cipher machine, a rounded wooden case with a
 * keyboard of round keys on its front and a row of four notched rotors
 * standing half out of the lid. The pointer picks a rotor by where it stands
 * along the row: it steps forward several positions, its neighbours step
 * once, staggered from it. At rest the rotors sit at uneven positions, one
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is each rotor's
 * rest centre on screen.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, circ, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 13, X0 = 14, W = 72, D = 60, TOP = 22, R = 13, RW = 6, YC = 14, FAV = 2;
const REST = [3, 11, 7, 18], TEETH = 10;
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [X0, YC - R, TOP + R + 9], [X0 + (N - 1) * STEP, YC, TOP + R + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the case, and the keyboard on its front half
  const [cr, ci] = rings(0, 0, W, D, 7, 1.6);
  const box = solid(g);
  put(box, prism(P, front, cr, ci, 0, TOP));
  let keys = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) keys += poly(ringAt(P, disc(12 + c * 10 + (r % 2) * 4, 34 + r * 8, 2.6), TOP));
  mk("path", { class: "nf lo", d: keys }, box.g);
  // the slot the rotors stand in
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(X0 - 5, YC - 4, X0 + (N - 1) * STEP + 5, YC + 4, 2, 4), TOP)) }, box.g);

  // a rotor: a disc on an axle along x, sunk in the lid; lifted, more of it shows
  const arc = (x, r, h) => {
    const a0 = Math.asin(Math.min(0.9, h / r)), pts = [];
    for (let i = 0; i <= 24; i++) { const t = -a0 + (i / 24) * (Math.PI + 2 * a0); pts.push([x, YC + r * Math.cos(t), TOP + h + r * Math.sin(t)]); }
    return pts;
  };
  const rotors = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, grp = mk("g", {}, g);
    const sil = mk("path", { class: "sil" }, grp), cr = mk("path", { class: "nf lo" }, grp), teeth = mk("path", { class: "nf" }, grp);
    rotors.push({ k, x, sil, cr, teeth, pos: tween(REST[k]), z: tween(k === FAV ? 3 : 0), last: "" });
  }

  function draw(r, pos, h) {
    const key = pos.toFixed(3) + "," + h.toFixed(3);
    if (key === r.last) return;
    r.last = key;
    r.sil.setAttribute("d", poly(hull(arc(r.x - RW / 2, R, h).concat(arc(r.x + RW / 2, R, h)).map((p) => P(...p)))));
    r.cr.setAttribute("d", open(arc(r.x + RW / 2 - 1.2, R - 1.2, h + 0.1).map((p) => P(...p))));
    let d = "";
    const xf = r.x + RW / 2;
    for (let i = 0; i < TEETH; i++) {
      const t = (i / TEETH) * Math.PI * 2 + (pos / 26) * Math.PI * 2;
      const s = Math.sin(t), c = Math.cos(t);
      if (h + (R - 3.5) * s < 1) continue;
      d += seg(P(xf, YC + (R - 3.5) * c, TOP + h + (R - 3.5) * s), P(xf, YC + (R - 0.6) * c, TOP + h + (R - 0.6) * s));
    }
    r.teeth.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    rotors.forEach((r) => { draw(r, tval(r.pos, now), tval(r.z, now)); if (!tdone(r.pos, now) || !tdone(r.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = rotors.map((r) => P(r.x, YC, TOP + R / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 22 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rotors.forEach((r, k) => {
      const dd = Math.abs(k - a), p = a < 0 ? REST[k] : REST[k] + (dd === 0 ? 5 : dd === 1 ? 1 : 0);
      tset(r.pos, p, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      tset(r.z, a < 0 ? (k === FAV ? 3 : 0) : dd === 0 ? 9 : dd === 1 ? 3 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `r${a + 1} · ${String((REST[a] + 5) % 26).padStart(2, "0")}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "ciphermachine",
  means: "A rotor cipher machine: the rotor under the pointer steps forward several notches, and its neighbours step once after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[213, 114], [261, 138], [189, 102], null],
  mount,
});
