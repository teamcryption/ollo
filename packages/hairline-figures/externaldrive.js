/**
 * Backup drive: an open laptop on a desk mat, a cable running to a chunky
 * external drive beside it. On the drive's top a meter of eight cells
 * shows the backup. The pointer picks a cell along the drive: the cells up
 * to it rise, the rest sink, staggered from it, and the leading cell is
 * bright. At rest the backup is five cells in. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, DX0 = 58, DX1 = 86, DY0 = 0, DY1 = 54, TOPZ = 4, DZ = 20;
const SY0 = 7, PITCH = 5.6, SL = 4.2, FAV = 4, ON = 6, OFF = 0.7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-4, -10, 0], [92, -10, 0], [92, 60, 0], [-4, 60, 0], [0, -10, 42], [48, -10, 42], [DX0, DY0, DZ + ON]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pl = (pts, r) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));

  // desk mat
  { const [r, i] = rings(-4, -10, 92, 60, 5, 1.4); put(solid(g), prism(P, front, r, i, 0, TOPZ)); }
  // laptop screen, hinged at the back of the base and tipped back
  const T = 0.24, H = 36, HZ = TOPZ + 2.6, HY = 3;
  const sp = (x, h, d) => [x, HY - h * Math.sin(T) - d * Math.cos(T), HZ + h * Math.cos(T) - d * Math.sin(T)];
  const scr = (d, inset) => [[3 + inset, inset, d], [45 - inset, inset, d], [45 - inset, H - inset, d], [3 + inset, H - inset, d]]
    .map(([x, h, dd]) => sp(x, h, dd));
  mk("path", { class: "sil", d: pl(scr(1.8, 0), 3) }, g);
  mk("path", { class: "sil", d: pl(scr(0, 0), 3) }, g);
  mk("path", { class: "nf lo", d: pl(scr(0, 3), 1.5) }, g);
  // laptop base: keyboard and touchpad
  const base = solid(g);
  { const [r, i] = rings(3, HY, 45, 38, 3, 1); put(base, prism(P, front, r, i, TOPZ, HZ)); }
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(7, 7, 41, 23, 1.6, 3), HZ)) + poly(ringAt(P, rrect(18, 26, 30, 34, 1.6, 3), HZ)) }, base.g);
  // the cable, lying on the mat
  mk("path", { class: "nf lo", d: open([[45, 24, TOPZ + 1], [50, 26, TOPZ], [54, 34, TOPZ], [DX0, 36, TOPZ + 2]].map((p) => P(...p))) }, g);

  // the drive, and the meter's well on its top
  const drive = solid(g);
  { const [r, i] = rings(DX0, DY0, DX1, DY1, 7, 1.5); put(drive, prism(P, front, r, i, TOPZ, DZ)); }
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(DX0 + 3, SY0 - 2.4, DX1 - 3, SY0 + N * PITCH + 1, 3, 4), DZ)) }, drive.g);
  const cells = [];
  for (let k = 0; k < N; k++) {
    const y = SY0 + k * PITCH;
    cells.push({ k, y, el: solid(g), z: tween(k <= FAV ? ON : OFF), last: NaN });
  }
  function draw(c, h) {
    if (h === c.last) return;
    c.last = h;
    const [r, i] = rings(DX0 + 5, c.y, DX1 - 5, c.y + SL, 1.4, 0.6);
    put(c.el, prism(P, front, r, i, DZ, DZ + h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cells.forEach((c) => { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the drive's resting top, cell by its place along the drive
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ + 1.5);
    if (x < DX0 - 3 || x > DX1 + 3 || y < DY0 - 3 || y > DY1 + 3) return -1;
    return clamp(Math.floor((y - SY0) / PITCH), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), lvl = a < 0 ? FAV : a;
    act = a;
    cells.forEach((c, k) => {
      tset(c.z, k <= lvl ? ON : OFF, now, Math.abs(k - lvl) * stag);
      c.el.sil.classList.toggle("hi", k === lvl);
    });
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / N) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "externaldrive",
  means: "A laptop backing up to an external drive: the meter on the drive fills to the cell under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[275, 175], [249, 188], [210, 209], null],
  mount,
});
