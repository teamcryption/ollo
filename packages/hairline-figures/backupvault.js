/**
 * Backup vault: a safe on a slab, its door on the right face with a dial and
 * a handle, and on its left face a row of four drive slots over a plinth
 * whose top carries a rail per slot. A drive cartridge rides each rail. The
 * pointer picks a drive: it slides home into the safe, bright, and the
 * others slide out in steps away from it, staggered. At rest the drives sit
 * unevenly out and the half-drawn one is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the cartridges' resting middles. Only the part of a drive
 * outside the face is drawn.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [7, 15.5, 24, 32.5], DW = 6.4, FY = 28, Z0 = 11, Z1 = 20, MAX = 16, REST = [4, 11, 6.5, 2], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-5, -5, 0], [44, 50, 0], [44, -5, 0], [-5, 50, 0], [0, 0, 38], [40, 0, 38]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  box(g, -5, -5, 44, 50, -3, 0, 6, 1.4);
  // the safe: door, dial and handle on the right face, drive slots on the left face
  const safe = box(g, 0, 0, 38, FY, 0, 38, 4, 1.4);
  const onX = (q, x, cz, cy) => P(x, cy + q.u, cz + q.v);
  let d = poly(rrect(4, 5, 24, 33, 2, 4).map((q) => P(38, q.u, q.v)));
  d += poly(circ(4, 16).map((q) => onX(q, 38, 21, 14))) + poly(circ(1.4, 10).map((q) => onX(q, 38, 21, 14)));
  d += seg(P(38, 14, 25), P(38, 14, 23.6)) + seg(P(38, 20, 13), P(38, 20, 8));
  d += XS.map((x) => poly(rrect(x - DW / 2 - 0.6, Z0 + 0.4, x + DW / 2 + 0.6, Z1 + 0.6, 1, 3).map((q) => P(q.u, FY, q.v)))).join("");
  mk("path", { class: "nf lo", d }, safe.g);
  // the plinth and its rails
  const pl = box(g, 1, FY - 1, 38, 46, 0, Z0, 2.5, 1);
  mk("path", { class: "nf lo", d: XS.map((x) => seg(P(x - 2, FY + 1, Z0), P(x - 2, 45, Z0)) + seg(P(x + 2, FY + 1, Z0), P(x + 2, 45, Z0))).join("") }, pl.g);

  const drives = XS.map((x, k) => {
    const el = solid(g);
    return { k, x, el, grip: mk("path", { class: "nf lo" }, el.g), out: tween(REST[k]), last: NaN };
  });
  function draw(dv, o) {
    if (o === dv.last) return;
    dv.last = o;
    const x0 = dv.x - DW / 2, x1 = dv.x + DW / 2, y = FY + o;
    const [r, i] = rings(x0, FY, x1, y, 1.2, Math.min(0.8, o * 0.4));
    put(dv.el, prism(P, front, r, i, Z0 + 1, Z1));
    dv.grip.setAttribute("d", seg(P(x0 + 1.6, y, Z1 - 2.5), P(x1 - 1.6, y, Z1 - 2.5)) + seg(P(x0 + 1.6, y, Z0 + 3), P(x1 - 1.6, y, Z0 + 3)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    drives.forEach((dv) => { draw(dv, tval(dv.out, now)); if (!tdone(dv.out, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed plane through the resting drives, the nearest slot along x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, (Z0 + Z1) / 2);
    if (x < 1 || x > 38 || y < FY - 3 || y > 48) return -1;
    return clamp(Math.round((x - XS[0]) / 8.5), 0, XS.length - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drives.forEach((dv, k) => {
      const o = a < 0 ? REST[k] : k === a ? 1 : clamp(5 * Math.abs(k - a), 1, MAX);
      tset(dv.out, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      dv.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "drive " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "backupvault",
  means: "A backup safe with drive cartridges on rails: the drive under the pointer slides home, the others slide out in steps from it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[153, 168], [171, 177], [207, 195], null],
  mount,
});
