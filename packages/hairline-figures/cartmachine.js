/**
 * Broadcast cart: a cart machine deck with its slot in the front face and a
 * tape cartridge waiting half in the slot, a round start button on top. The
 * pointer over the deck slides the cartridge home, and the start button
 * takes the bright from it: the cart is playing. At rest the cartridge is
 * out, bright. The slider is how deep the cartridge seats.
 *
 * The pattern: one discrete change (a 700ms tween) that moves the highlight.
 */
const {
  Cam, clamp, fit, facing, circ, prism, proj, rings, rrect, unproj, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid, poly,
} = HL;

const X1 = 100, Y1 = 64, ZD = 34, CX0 = 22, CX1 = 78, CZ0 = 15, CZ1 = 23, CL = 72, OUT = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [X1, 0, 0], [0, Y1 + CL - OUT, 0], [X1, Y1 + CL - OUT, 0], [0, 0, ZD + 3], [X1, Y1, ZD + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(0, 0, X1, Y1, 5, 1.8);
  put(solid(g), prism(P, front, dr, di, 0, ZD));
  const slot = rrect(CX0 - 3, CZ0 - 2.5, CX1 + 3, CZ1 + 2.5, 2, 4).map((q) => P(q.u, Y1, q.v));
  mk("path", { class: "nf", d: poly(slot) }, g);
  const btn = solid(g);
  put(btn, prism(P, front, circ(6, 28).map((q) => ({ ...q, u: q.u + 80, v: q.v + 20 })), circ(4.6, 28).map((q) => ({ ...q, u: q.u + 80, v: q.v + 20 })), ZD, ZD + 3));
  const lamp = solid(g);
  put(lamp, prism(P, front, circ(2.4, 16).map((q) => ({ ...q, u: q.u + 64, v: q.v + 20 })), null, ZD, ZD + 1.5));
  const cart = solid(g);

  const tw = tween(OUT);
  let last = NaN;
  function draw(ins) {
    if (ins === last) return;
    last = ins;
    const [cr, ci] = rings(CX0, Y1, CX1, Y1 + CL - ins, 2.5, 3);
    put(cart, prism(P, front, cr, ci, CZ0, CZ1));
  }
  const B = register(stage, (_dt, now) => { draw(tval(tw, now)); return !tdone(tw, now); });
  bag.add(B.unregister);

  let on = null;
  function set(a) {
    if (a === on) return;
    on = a;
    tset(tw, a ? clamp(deep, 40, CL - 6) : OUT, performance.now(), 0);
    cart.sil.classList.toggle("hi", !a);
    btn.sil.classList.toggle("hi", a);
    read.textContent = a ? "40s" : "rest";
    B.wake();
  }
  set(false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], CZ0);
      set(x > -25 && x < X1 + 25 && y > -40 && y < Y1 + CL - OUT + 25);
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; if (on) { tset(tw, clamp(v, 40, CL - 6), performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "cartmachine",
  means: "A broadcast cart deck: the pointer slides the tape cartridge home into the slot, and the start button lights.",
  rules: [1, 4, 5, 8],
  range: [44, 56, 66],
  tour: [[151, 184], [257, 176], [138, 190], null],
  mount,
});
