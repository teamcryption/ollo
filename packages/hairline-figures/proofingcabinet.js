/**
 * Proofing cabinet: a tall bakery cabinet on four castors with a glass door
 * and a long handle, five trays racked inside, three dough balls on each.
 * The pointer's height up the door is how far the dough has proved: the
 * balls swell and rise, most on the tray nearest the pointer, falling off
 * tray by tray from it, and that tray is bright. At rest the dough is
 * unevenly proved, one tray bright. The slider is the falloff.
 *
 * The pattern: a stack read by height on screen; each tray follows its own
 * spring toward the pointer's height.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 46, D = 34, Z0 = 5, H = 100, TZ = [16, 32, 48, 64, 80], XS = [11, 23, 35], YB = 23;
const REST = [0.35, 0.6, 0.2, 0.75, 0.4], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fall = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, H], [W, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // castors, then the cabinet body
  for (const [x, y] of [[3, 3], [W - 7, 3], [3, D - 7], [W - 7, D - 7]]) {
    const [r, i] = rings(x, y, x + 4, y + 4, 2, 0.6);
    put(solid(g), prism(P, front, r, i, 0, Z0));
  }
  const [cr, ci] = rings(0, 0, W, D, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, Z0, H));

  // trays and dough, bottom to top
  const trays = TZ.map((z, i) => {
    const grp = mk("g", {}, g);
    const [r] = rings(4, 13, W - 4, D - 1, 1.5, 0.6);
    const plate = solid(grp);
    put(plate, prism(P, front, r, null, z, z + 1.2));
    const balls = XS.map(() => mk("path", { class: "sil" }, grp));
    return { i, z, plate, balls, s: spring(REST[i]), last: NaN };
  });

  // the glass door: a rounded frame on the front face, and its handle
  const door = fillet([[3, Z0 + 4], [W - 3, Z0 + 4], [W - 3, H - 5], [3, H - 5]].map(([x, z]) => [x, z]), [3, 3, 3, 3], 4);
  mk("path", { class: "nf", d: poly(door.map(([x, z]) => P(x, D, z))) + seg(P(W - 6, D, 40), P(W - 6, D, 70)) }, g);

  function ball(x, z, t) {
    const R = 3.6 + 2.6 * t, h = 3 + 6 * t;
    const at = (rad, zz) => ringAt(P, rrect(x - rad, YB - rad, x + rad, YB + rad, rad, 4), zz);
    return poly(hull(at(R, z).concat(at(R * 0.82, z + h * 0.55), at(R * 0.4, z + h))));
  }
  function draw(tr, t) {
    if (t === tr.last) return;
    tr.last = t;
    tr.balls.forEach((b, j) => b.setAttribute("d", ball(XS[j], tr.z + 1.2, clamp(t + (j - 1) * 0.06, 0, 1))));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    trays.forEach((tr) => { if (stepS(tr.s, dt)) moving = true; draw(tr, tr.s.x); });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer's height against the trays' resting fronts on the door
  const ys = TZ.map((z) => P(W / 2, D, z)[1]), xl = P(0, D, 50)[0], xr = P(W, D, 50)[0];
  function hit([sx, sy]) {
    if (sx < xl - 6 || sx > xr + 6 || sy > ys[0] + 14 || sy < ys[4] - 22) return null;
    const p = clamp((ys[0] + 8 - sy) / (ys[0] - ys[4] + 16), 0, 1);
    let a = 0;
    ys.forEach((y, i) => { if (Math.abs(y - sy) < Math.abs(ys[a] - sy)) a = i; });
    return { p, a };
  }

  let act = -2;
  function setActive(h) {
    const a = h ? h.a : -1;
    trays.forEach((tr, i) => { tr.s.t = h ? clamp(h.p - Math.abs(i - a) * fall, 0.05, 1) : REST[i]; });
    if (a !== act) {
      act = a;
      trays.forEach((tr, i) => {
        const on = i === (a < 0 ? FAV : a);
        tr.plate.sil.classList.toggle("hi", on);
        tr.balls.forEach((b) => b.classList.toggle("hi", on));
      });
    }
    read.textContent = h ? Math.round(h.p * 100) + "%" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fall = v; }, destroy: bag.dispose };
}

hairline({
  name: "proofingcabinet",
  means: "A proofing cabinet: dough balls on its trays rise as the pointer moves up the glass door, most on the nearest tray.",
  rules: [1, 3, 5, 8],
  range: [0, 0.12, 0.25],
  tour: [[171, 245], [171, 151], [171, 100], null],
  mount,
});
