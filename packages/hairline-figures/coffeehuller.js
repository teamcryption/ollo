/**
 * Coffee huller: a ribbed drum lying on a stand, a hopper on top, a crank on
 * its end and a chute running down the front. The pointer left to right sets
 * the drum's speed: the drum and crank turn as it winds up, and husks stream
 * off the chute onto a pile, more the faster it runs. At rest it is still,
 * a few husks on the pile, the hopper bright. The slider is its top speed.
 *
 * The pattern: a continuous speed on a spring, the turn read from it; the
 * hit is a static screen band (rule 01). Nothing runs once the spring lands.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, rrect, ringAt, run, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DR = 16, DZ = 46, DX = 26, TOP = 120, N = 9;
const PILE = [[-4, 62], [3, 60], [0, 66], [-8, 66], [6, 65], [-2, 70], [9, 70], [-9, 61], [2, 74]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-30, -18, 0], [30, 18, 0], [30, -18, 0], [-30, 18, 0], [-18, -16, 84], [18, 16, 84], [0, 78, 0], [42, 0, 64], [42, 0, 28]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-30, -18, 30, 18, 5, 2);
  put(solid(g), prism(P, front, sr, si, 0, DZ - DR + 2));
  // the drum: a cylinder along x, as two end rings in the y-z plane
  const end = (x, r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(x, r * Math.cos(t), DZ + r * Math.sin(t)); });
  const drum = mk("path", { d: poly(hull(end(-DX, DR).concat(end(DX, DR)))), class: "sil" }, g);
  mk("path", { d: poly(end(DX, DR - 2.2)), class: "nf lo" }, g);
  const ribs = mk("path", { class: "nf lo" }, g);
  // the hopper: a funnel whose top is wider than its foot
  const foot = rrect(-8, -7, 8, 7, 3, 4), mouth = rrect(-18, -16, 18, 16, 6, 4), inner = rrect(-16, -14, 16, 14, 4, 4);
  const hop = mk("path", { d: poly(hull(ringAt(P, foot, DZ + DR - 2).concat(ringAt(P, mouth, 84)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, inner, 84)), class: "nf lo" }, g);
  // the chute: a sloped tray off the front of the drum
  const tray = [[-10, 12, 40], [10, 12, 40], [13, 50, 14], [-13, 50, 14]];
  mk("path", { d: poly(hull(tray.map((p) => P(...p)).concat(tray.map(([x, y, z]) => P(x, y, z - 3))))), class: "sil" }, g);
  mk("path", { d: seg(P(-8, 14, 39), P(-11, 48, 13.5)) + seg(P(8, 14, 39), P(11, 48, 13.5)), class: "nf lo" }, g);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);
  const husks = PILE.map(() => flatDot(g, C, 2.6, "dot off"));

  const rpm = spring(0);
  let last = NaN;
  function draw() {
    const v = Math.round(rpm.x * 10) / 10;
    if (v === last) return;
    last = v;
    const a = (v * 6 * Math.PI) / 180 + 0.6;
    let d = "";
    for (let k = 0; k < 6; k++) {
      const t = a + (k * Math.PI) / 3, c = Math.cos(t), s = Math.sin(t);
      if (0.612 * c + 0.5 * s > 0.08) d += seg(P(-DX + 2, DR * c, DZ + DR * s), P(DX - 2, DR * c, DZ + DR * s));
    }
    ribs.setAttribute("d", d);
    const hx = 30, hy = 14 * Math.cos(a + 2), hz = DZ + 14 * Math.sin(a + 2);
    const bar = (p, q, w) => poly(hull([[0, -w, -w], [0, w, -w], [0, w, w], [0, -w, w]].flatMap(([, y, z]) => [P(p[0], p[1] + y, p[2] + z), P(q[0], q[1] + y, q[2] + z)])));
    arm.setAttribute("d", bar([DX + 1, 0, DZ], [hx, hy, hz], 2));
    knob.setAttribute("d", bar([hx, hy, hz], [hx + 10, hy, hz], 2.2));
    const fly = Math.round((N - 3) * (v / TOP));
    husks.forEach((h, k) => {
      if (k >= fly) { const [x, y] = PILE[k]; place(h, P(x, y, 0)); return; }
      const s = ((k + 0.5) / Math.max(fly, 1) + v / 40) % 1, x = ((k * 7) % 11) - 5;
      place(h, P(x * s, lerp(50, 64, s), 14 * (1 - s * s) + 2));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(rpm, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, DZ)[0], cy = P(0, 0, DZ)[1];
  function retarget(t) {
    const over = t !== null;
    rpm.t = over ? clamp(t, 0.1, 1) * TOP * reach : 0;
    hop.classList.toggle("hi", !over);
    drum.classList.toggle("hi", over);
    read.textContent = over ? Math.round(rpm.t) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => retarget(Math.abs(sx - cx) < 120 && Math.abs(sy - cy) < 110 ? (sx - cx + 90) / 180 : null),
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "coffeehuller",
  means: "A coffee huller: the pointer sets the drum's speed, the crank turns, and husks stream off the chute onto a pile.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[185, 130], [220, 120], [255, 160], null],
  mount,
});
