/**
 * Tax office: a pedestal desk with drawers, a box of standing folders at its
 * back, a fan of five forms spread across the top and a rubber stamp waiting
 * beside them. The pointer picks a form by where it is along the fan: it
 * slides out toward the reader and comes to the top, its neighbours ease out
 * after it, staggered, and the stamp moves over and comes down on it. At rest
 * one form is half pulled, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the form
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 72, DY = 34, TZ = 33, N = 5, FW = 15, FL = 19, FAV = 2, OUT = 9;
const FX = (k) => 24 + k * 6.5, FY = (k) => 5 + k * 1.4;
const SX0 = 62, SY0 = 9;
const disc = (cx, cy, r) => circ(r, 18).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-5, -5, -3], [DX + 5, DY + 8, -3], [DX + 5, -5, -3], [-5, DY + 8, -3], [6, 6, 52], [SX0, SY0, TZ + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, parent) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent || g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-5, -5, DX + 5, DY + 8, -3, 0, 4, 1.4);
  // two pedestals of drawers, then the top over them
  for (const x0 of [2, DX - 20]) {
    const ped = box(x0, 2, x0 + 18, DY - 2, 0, TZ - 3, 1.5, 0.8);
    let d = "";
    for (const z of [10, 20]) d += seg(P(x0 + 1, DY - 2, z), P(x0 + 17, DY - 2, z));
    for (const z of [5, 15, 25]) d += seg(P(x0 + 7, DY - 2, z), P(x0 + 11, DY - 2, z));
    mk("path", { class: "nf lo", d }, ped.g);
  }
  box(0, 0, DX, DY, TZ - 3, TZ, 2, 1);
  // standing folders, back to front, then the box that holds them
  [[5, 50], [8.5, 47], [12, 49]].forEach(([y, h], k) => {
    box(5, y, 21, y + 1.6, TZ, h, 0.7, 0.3);
    const tx = 7 + k * 4.5;
    box(tx, y, tx + 4, y + 1.6, h - 0.5, h + 2, 0.7, 0.3);
  });
  box(3, 3, 23, 16, TZ, TZ + 9, 1.5, 0.8);

  // the forms: each a thin sheet with ruled lines and a box for the signature
  const forms = [];
  for (let k = 0; k < N; k++) forms.push({ k, x: FX(k), el: solid(g), lines: mk("path", { class: "nf lo" }, g), y: tween(k === FAV ? 4 : 0), z: tween(TZ + 0.5 * k), last: "" });
  const st = { base: solid(g), stem: solid(g), knob: solid(g), x: tween(SX0), y: tween(SY0), z: tween(TZ), last: "" };
  for (const f of forms) f.lines.remove();

  function drawForm(f, y, z) {
    const key = y.toFixed(2) + "," + z.toFixed(2);
    if (key === f.last) return false;
    f.last = key;
    const y0 = FY(f.k) + y, [r, i] = rings(f.x, y0, f.x + FW, y0 + FL, 1, 0.5);
    put(f.el, prism(P, front, r, i, z, z + 0.6));
    const t = z + 0.6, L = (a, b, yy) => seg(P(f.x + a, y0 + yy, t), P(f.x + b, y0 + yy, t));
    f.lines.setAttribute("d", L(2.5, 12.5, 4) + L(2.5, 10, 7) + L(2.5, 12.5, 10) + L(2.5, 8, 13) + L(9, 13, 15.5) + L(9, 13, 17) + seg(P(f.x + 9, y0 + 15.5, t), P(f.x + 9, y0 + 17, t)) + seg(P(f.x + 13, y0 + 15.5, t), P(f.x + 13, y0 + 17, t)));
    if (!f.lines.parentNode) f.el.g.appendChild(f.lines);
    return true;
  }
  function drawStamp(x, y, z) {
    const key = x.toFixed(2) + "," + y.toFixed(2) + "," + z.toFixed(2);
    if (key === st.last) return;
    st.last = key;
    const [r, i] = rings(x - 3.2, y - 3.2, x + 3.2, y + 3.2, 1.2, 0.6);
    put(st.base, prism(P, front, r, i, z, z + 2.4));
    put(st.stem, prism(P, front, disc(x, y, 1.3), disc(x, y, 0.7), z + 2.4, z + 8));
    put(st.knob, prism(P, front, disc(x, y, 2.6), disc(x, y, 1.8), z + 8, z + 11.5));
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of forms) { drawForm(f, tval(f.y, now), tval(f.z, now)); if (!tdone(f.y, now) || !tdone(f.z, now)) moving = true; }
    drawStamp(tval(st.x, now), tval(st.y, now), tval(st.z, now));
    if (!tdone(st.x, now) || !tdone(st.y, now) || !tdone(st.z, now)) moving = true;
    // paint the sheets from the lowest up, so the chosen one lies on top; the stamp over all
    const order = forms.slice().sort((a, b) => tval(a.z, now) - tval(b.z, now));
    const key = order.map((f) => f.k).join();
    if (key !== painted) { painted = key; for (const f of order) g.appendChild(f.el.g); for (const s of [st.base, st.stem, st.knob]) g.appendChild(s.g); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest resting form middle along screen x, within the desk top's band
  const mids = forms.map((f) => P(f.x + FW / 2, FY(f.k) + FL / 2, TZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    forms.forEach((f, k) => {
      const d = Math.abs(k - a);
      const y = a < 0 ? (k === FAV ? 4 : 0) : d === 0 ? OUT : d === 1 ? 3 : d === 2 ? 1 : 0;
      const delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(f.y, y, now, delay);
      tset(f.z, k === a ? TZ + 0.5 * N : TZ + 0.5 * k, now, 0);
      f.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    const on = a >= 0;
    tset(st.x, on ? FX(a) + FW * 0.62 : SX0, now, 0);
    tset(st.y, on ? FY(a) + OUT + FL * 0.72 : SY0, now, 0);
    tset(st.z, on ? TZ + 0.5 * N + 0.6 : TZ, now, 0);
    read.textContent = a < 0 ? "rest" : "form " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "taxoffice",
  means: "A desk with folders, a fan of forms and a stamp: the form under the pointer slides out on top and the stamp comes down on it.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[180, 150], [200, 160], [220, 170], null],
  mount,
});
