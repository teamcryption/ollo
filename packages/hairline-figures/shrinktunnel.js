/**
 * Shrink tunnel: a roller conveyor running through a low heated tunnel, its
 * near mouth hung with strip curtains, and a box in loose film waiting on
 * the rollers. The conveyor carries the box along toward the pointer, on a
 * spring; through the heat the film draws tight, so the box comes out crisp
 * where it went in puffed. At rest the box waits at the entry and the
 * curtains are bright. The read-out is the heat where the box stands; the
 * slider is the tunnel's setting.
 *
 * The pattern: a continuous follow along one axis; the hit is on the bed plane.
 */
const {
  Cam, clamp, fit, facing, lerp, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BED = 8, TX0 = -22, TX1 = 22, TY = 16, TH = 30, XMIN = -48, XMAX = 52, REST = -44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let heat = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-62, -12, 0], [62, 12, 0], [62, -12, 0], [-62, 12, 0], [TX0, -TY, TH], [TX1, TY, TH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-62, -12, 62, 12, 4, 1.2);
  const bed = solid(g);
  put(bed, prism(P, front, br, bi, 0, BED));
  let rl = "";
  for (let x = -57; x <= 57; x += 6) if (x < TX0 - 2 || x > TX1 + 2) rl += seg(P(x, -10, BED), P(x, 10, BED));
  mk("path", { class: "nf lo", d: rl }, bed.g);

  // the tunnel, its near mouth hung with strip curtains
  const [tr, ti] = rings(TX0, -TY, TX1, TY, 6, 1.8);
  const tunnel = solid(g);
  put(tunnel, prism(P, front, tr, ti, 0, TH));
  mk("path", { class: "nf lo", d: [-8, 0, 8].map((x) => seg(P(x, -TY + 4, TH), P(x, TY - 4, TH))).join("") }, tunnel.g);
  const M0 = -11, M1 = 11, MZ = BED + 18;
  mk("path", { class: "nf", d: poly(rrect(M0, BED, M1, MZ, 3, 4).map((q) => P(TX1, q.u, q.v))) }, tunnel.g);
  let cd = "";
  for (let y = M0 + 2.75; y < M1 - 1; y += 2.75) cd += seg(P(TX1, y, MZ - 1.5), P(TX1, y, BED + 0.5));
  const curtain = mk("path", { class: "nf", d: cd }, tunnel.g);

  const box = solid(g);
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const bx = Math.round(sp.x * 20) / 20;
    if (bx === last) return;
    last = bx;
    const f = clamp((bx - TX0) / (TX1 - TX0), 0, 1), h = 7 + 2.6 * (1 - f), hz = 10 + 3 * (1 - f), r = lerp(4.6, 1.6, f);
    let x0 = bx - h, x1 = bx + h;
    if (x1 > TX1 && x0 < TX1) { x0 = TX1; g.appendChild(box.g); } else if (x0 >= TX1) g.appendChild(box.g); else tunnel.g.before(box.g);
    if (x1 - x0 < 1) { box.sil.setAttribute("d", ""); box.cr.setAttribute("d", ""); return; }
    const [ring, inner] = rings(x0, -h, x1, h, r, 1);
    put(box, prism(P, front, ring, inner, BED, BED + hz));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], BED) : [0, 99];
    const over = Math.abs(y) < 28 && x > -74 && x < 74;
    sp.t = over ? clamp(x, XMIN, XMAX) : REST;
    const d = Math.max(TX0 - sp.t, sp.t - TX1, 0);
    box.sil.classList.toggle("hi", over);
    curtain.classList.toggle("hi", !over);
    read.textContent = over ? Math.max(30, Math.round((heat - d * 3) / 5) * 5) + "°C" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { heat = v; }, destroy: bag.dispose };
}

hairline({
  name: "shrinktunnel",
  means: "A shrink tunnel: the conveyor carries a film-wrapped box toward the pointer, and through the heat the film draws tight.",
  rules: [1, 3, 5, 6],
  range: [120, 160, 200],
  tour: [[130, 130], [200, 166], [273, 181], null],
  mount,
});
