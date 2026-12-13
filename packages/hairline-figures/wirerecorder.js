/**
 * Wire recorder: a deck with two flat spools, a recording head between them
 * and the steel wire running from one spool through the head to the other.
 * The pointer, along the deck, is how much wire has spooled across: the left
 * pack shrinks, the right one grows, both spools turn, and the wire is
 * bright. At rest a third has gone across and the head is bright. The
 * read-out is the take-up spool's speed. The slider is how many turns a full
 * transfer takes.
 *
 * The pattern: a continuous value on a spring; the hit is on the deck's plane.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 40, RMIN = 9, RMAX = 21, DECK = 6, H = 8, FL = 24, REST = 0.3, WZ = DECK + 5;
const disc = (x, y, r, n = 44) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-70, -34, 0], [70, 34, 0], [70, -34, 0], [-70, 34, 0], [RX, 0, DECK + H + 3], [-RX, 0, DECK + H + 3]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-70, -34, 70, 34, 10, 2);
  put(solid(g), prism(P, front, dr, di, 0, DECK));

  function reel(x) {
    const grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, 0, FL), disc(x, 0, FL - 2), DECK, DECK + 1.4));
    const pack = solid(grp), spokes = mk("path", { class: "nf lo" }, grp);
    put(solid(grp), prism(P, front, disc(x, 0, 4, 20), disc(x, 0, 2.8, 20), DECK + H, DECK + H + 2.5));
    return { x, pack, spokes };
  }
  const L = reel(-RX);
  const wireL = mk("path", { class: "nf" }, g);
  const [hr, hi] = rings(-7, 19, 7, 29, 2.5, 1);
  const head = solid(g);
  put(head, prism(P, front, hr, hi, DECK, DECK + 10));
  const R = reel(RX);
  const wireR = mk("path", { class: "nf" }, g);

  const f = spring(REST);
  let last = NaN, over = false;
  function drawReel(rl, r, a) {
    put(rl.pack, prism(P, front, disc(rl.x, 0, r), disc(rl.x, 0, r - 1.6), DECK + 1.4, DECK + H));
    let d = "";
    for (const k of [0, Math.PI]) {
      const c = Math.cos(a + k), s = Math.sin(a + k);
      d += seg(P(rl.x + 5.5 * c, 5.5 * s, DECK + H), P(rl.x + (r - 2.6) * c, (r - 2.6) * s, DECK + H)) + " ";
    }
    rl.spokes.setAttribute("d", d);
  }
  function draw() {
    const v = f.x;
    if (Math.abs(v - last) < 1e-4) return;
    last = v;
    const rL = lerp(RMAX, RMIN, v), rR = lerp(RMIN, RMAX, v), a = v * turns * Math.PI * 2;
    drawReel(L, rL, -a);
    drawReel(R, rR, -a * 1.3);
    wireL.setAttribute("d", open([P(-RX, rL, WZ), P(-7, 24, WZ)]));
    wireR.setAttribute("d", open([P(7, 24, WZ), P(RX, rR, WZ)]));
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  function show(target) {
    f.t = target;
    head.sil.classList.toggle("hi", !over);
    wireL.classList.toggle("hi", over);
    wireR.classList.toggle("hi", over);
    read.textContent = over ? Math.round(900 / lerp(RMIN, RMAX, target)) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DECK);
      over = Math.abs(x) < 76 && Math.abs(y) < 40;
      show(over ? clamp((x + RX) / (2 * RX), 0, 1) : REST);
    },
    leave: () => { over = false; show(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  show(REST);
  return { set: (v) => { turns = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wirerecorder",
  means: "A wire recorder: along the deck the wire spools across from one reel to the other, through the head between them.",
  rules: [1, 3, 5, 8],
  range: [1, 3, 6],
  tour: [[159, 137], [200, 158], [241, 179], null],
  mount,
});
