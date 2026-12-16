/**
 * Pug mill: a horizontal clay barrel on a gearbox pedestal and a stand,
 * a motor behind the gearbox, a flared hopper on top and a tapered nozzle
 * at the front. A round log of clay comes out of the nozzle. The pointer's
 * place along the barrel's axis sets how far the log has extruded, on a
 * spring. At rest a short log shows, bright. The slider is how long the log
 * may grow.
 *
 * The pattern: one part follows the pointer (slide); the hit is the fixed
 * plane through the barrel's axis.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 30, BR = 11, BX0 = -40, BX1 = 20, NX = 30, NR = 6, TIP = 34, LR = 4.5, REST = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-64, -12, 0], [TIP + 44, 12, 0], [TIP + 44, -12, AZ + LR], [-64, 12, 0], [-22, -12, 56], [-64, 0, AZ + 12], [16, 12, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cx = (x, z, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(P(x, r * Math.cos(t), z + r * Math.sin(t))); } return o; };
  const half = (x, z, r) => { const o = []; for (let i = 0; i <= 20; i++) { const t = -0.68 + (i / 20) * 3.14; o.push(P(x, r * Math.cos(t), z + r * Math.sin(t))); } return open(o); };

  // the motor, cantilevered off the back of the gearbox, with cooling ribs
  const mg = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(cx(-64, AZ + 4, 8).concat(cx(-48, AZ + 4, 8)))) }, mg);
  mk("path", { class: "nf lo", d: half(-59, AZ + 4, 8) + half(-55, AZ + 4, 8) + half(-51, AZ + 4, 8) }, mg);
  // the gearbox pedestal and the stand under the barrel's front
  let [r, i] = rings(-50, -11, -36, 11, 3, 1.2);
  put(solid(g), prism(P, front, r, i, 0, AZ + 14));
  [r, i] = rings(4, -7, 14, 7, 2.5, 1);
  put(solid(g), prism(P, front, r, i, 0, AZ - 8));
  // the barrel, with a flange where the nozzle bolts on
  const bg = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(cx(BX0, AZ, BR).concat(cx(BX1, AZ, BR)))) }, bg);
  mk("path", { class: "nf lo", d: half(BX1 - 3, AZ, BR) + half(BX0 + 4, AZ, BR) }, bg);
  // the hopper: a top wider than its foot
  const foot = rrect(-30, -7, -14, 7, 3, 6), top = rrect(-34, -11, -10, 11, 4, 6), inner = rrect(-32.6, -9.6, -11.4, 9.6, 2.6, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, AZ + BR - 2).concat(ringAt(P, top, AZ + 25)))), crease: poly(ringAt(P, inner, AZ + 25)) });
  // the nozzle, tapering to its mouth
  const ng = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(cx(BX1, AZ, BR - 1).concat(cx(NX, AZ, NR), cx(TIP, AZ, NR)))) }, ng);
  mk("path", { class: "nf lo", d: poly(cx(TIP, AZ, NR - 0.6)) + half(NX, AZ, NR) }, ng);
  // the log of clay
  const lg = mk("g", {}, g), log = mk("path", { class: "sil hi" }, lg), end = mk("path", { class: "nf lo" }, lg);
  const sp = spring(REST);
  let last = NaN;

  function draw(len) {
    if (len === last) return;
    last = len;
    const xe = TIP + len;
    log.setAttribute("d", poly(hull(cx(TIP - 1, AZ, LR).concat(cx(xe - 1.2, AZ, LR), cx(xe, AZ, LR - 1.2)))));
    end.setAttribute("d", poly(cx(xe, AZ, LR - 1.2)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t, on) {
    sp.t = t;
    read.textContent = on ? Math.round(t * 0.5) + "cm" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, AZ);
    if (Math.abs(wy) > 32 || wx < -70 || wx > TIP + 70) return aim(REST, false);
    aim(clamp(wx - TIP, 4, reach), true);
  }
  aim(REST, false);
  bag.add(pointer(stage, { move, leave: () => aim(REST, false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "pugmill",
  means: "A clay pug mill: a round log of clay extrudes from the nozzle out toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [20, 36, 44],
  tour: [[333, 206], [276, 178], [310, 195], null],
  mount,
});
