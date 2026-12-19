/**
 * Collator: a paper collator, a tower of bin trays stacked on a spine over
 * a foot, each tray holding a sheet. The pointer picks a tray by its height
 * in the tower: that tray slides out the furthest, the trays above and
 * below slide out less, one by one from it. At rest the stack is fanned a
 * little, unevenly, one tray bright. The slider is the stagger.
 *
 * The pattern: stacked parts picked by their rest centres (rule 01), a
 * stagger by distance (rule 02); painted bottom to top.
 */
const {
  Cam, fit, facing, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, Z0 = 8, DZ = 8, TW = 30, TD = 26, OUT = 18;
const REST = [2, 5, 1, 9, 3, 6], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-10, -4, 0], [TW + OUT + 2, TD + 4, 0], [TW + OUT + 2, -4, 0], [-10, TD + 4, 0], [-10, -4, Z0 + N * DZ + 4], [TW + OUT, TD, Z0 + N * DZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-10, -4, TW + 4, TD + 4, 5, 1.6);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  const [sr, si] = rings(-8, -2, -1, TD + 2, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 5, Z0 + N * DZ + 4));

  const trays = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), sheet = mk("path", { class: "nf lo" }, s.g);
    trays.push({ k, z: Z0 + k * DZ, s, sheet, x: tween(REST[k]), last: NaN });
  }
  function draw(t, dx) {
    if (dx === t.last) return;
    t.last = dx;
    const [r, i] = rings(dx, 0, dx + TW, TD, 3, 1);
    put(t.s, prism(P, front, r, i, t.z, t.z + 2.2));
    t.sheet.setAttribute("d", poly(ringAt(P, rrect(dx + 4, 3, dx + TW - 5, TD - 3, 1, 4), t.z + 2.2)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of trays) { draw(t, tval(t.x, now)); if (!tdone(t.x, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the hit: each tray's rest centre on screen, nearest in y, inside the tower's width
  const mids = trays.map((t) => P(TW / 2 + 4, TD / 2, t.z + 1));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < DZ * 2.6 && Math.abs(mids[best][0] - sx) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    trays.forEach((t, k) => {
      const d = Math.abs(k - a), x = a < 0 ? REST[k] : Math.max(0, OUT - d * 6);
      tset(t.x, x, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bin " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "collator",
  means: "A paper collator: the bin tray under the pointer slides out furthest, the trays above and below fan out after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[172, 195], [198, 154], [198, 112], null],
  mount,
});
