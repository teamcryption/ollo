/**
 * Roller furler: a drum at the bow's tack, the forestay rising from it, and
 * the jib rolled round the stay. The pointer is how much sail to set: moving
 * out along the deck, the drum spins and the jib unrolls along the stay, its
 * clew reaching toward the pointer; the rolled part thins as it pays out. At
 * rest a third of the jib is set and the drum is bright.
 */
const {
  Cam, clamp, circ, facing, fit, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TACK = [0, 0, 9], HEAD = [-34, 0, 122], TOP = [-38, 0, 136], CLEW = [46, -46, 18], REST = 0.34;
const at = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-60, -22, -4], [16, 22, -4], [16, -22, -4], [-60, 22, -4], TOP, CLEW, [12, -18, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-60, -22, 16, 22, 12, 2), -4, 0));
  const drum = solid(g);
  put(drum, prism(P, front, circ(8, 40), circ(6.8, 40), 0, 7));
  const spins = [0, 1, 2].map(() => flatDot(g, C, 0.9, "dot off"));
  const sail = mk("path", {}, g), sheet = mk("path", { class: "nf lo" }, g);
  const roll = mk("path", { class: "sil" }, g);
  mk("path", { class: "nf sil", d: open([P(...TACK), P(...TOP)]) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const u = clamp(sp.x, 0, 1);
    if (Math.abs(u - drawn) < 1e-4) return;
    drawn = u;
    const clew = at(at(TACK, HEAD, 0.08), CLEW, u);
    sail.setAttribute("d", poly([P(...at(TACK, HEAD, 0.04)), P(...HEAD), P(...clew)]));
    sheet.setAttribute("d", open([P(...clew), P(12, -18, 0)]));
    const r = lerp(3.6, 1.3, u), base = at(TACK, HEAD, 0.04);
    roll.setAttribute("d", poly(hull([
      ...circ(r, 20).map((q) => P(base[0] + q.u, base[1] + q.v, base[2])),
      ...circ(r * 0.7, 20).map((q) => P(HEAD[0] + q.u, HEAD[1] + q.v, HEAD[2])),
    ])));
    spins.forEach((d, k) => {
      const a = u * Math.PI * 6 + (k * Math.PI * 2) / 3;
      place(d, P(5.4 * Math.cos(a), 5.4 * Math.sin(a), 7));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(u) {
    sp.t = u;
    drum.sil.classList.toggle("hi", !over);
    sail.classList.toggle("hi", over);
    read.textContent = over ? Math.round(u * 100) + "%" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x - 10, y) < 110;
      set(over ? clamp((x - y + 10) / 100, 0, 1) : REST);
    },
    leave: () => { over = false; set(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  set(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rollerfurler",
  means: "A roller furler at the bow: the drum spins and the jib unrolls along the forestay as the pointer moves out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[266, 263], [200, 250], [314, 263], null],
  mount,
});
