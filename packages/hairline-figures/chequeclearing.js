/**
 * Cheque deposit: a deposit machine on its floor plate, a rounded body with a
 * hood over its screen, a ledge with the cheque slot, a keypad on its side and
 * a receipt slot below. The pointer's position across the machine feeds the
 * cheque: it slides into the slot and the receipt grows out underneath. At
 * rest the cheque sits half in, bright. The slider is the receipt's length.
 *
 * The pattern: one continuous input on a spring.
 */
const {
  Cam, clamp, fit, facing, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 34, Y1 = 24, ZT = 66, ZL = 32, ZR = 20, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let len = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-12, -10, -3], [46, -10, -3], [46, Y1 + 26, -3], [-12, Y1 + 26, -3], [0, 0, ZT + 2], [X1, Y1, ZT + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (x0, x1, z0, z1) => poly([P(x0, Y1, z0), P(x1, Y1, z0), P(x1, Y1, z1), P(x0, Y1, z1)]);

  // floor plate and the machine's body
  box(g, -12, -10, 46, Y1 + 26, 6, 1.6, -3, 0);
  const body = box(g, 0, 0, X1, Y1, 5, 1.4, 0, ZT);
  // screen, slot lines and the keypad on the right side
  const keys = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const y = 5 + c * 4.6, z = 34 + r * 4.6;
    keys.push(poly([P(X1, y, z), P(X1, y + 3.2, z), P(X1, y + 3.2, z + 3.2), P(X1, y, z + 3.2)]));
  }
  mk("path", { class: "nf lo", d: face(6, 28, 40, 55) + face(9, 25, 43, 52) + seg(P(8, Y1, ZL + 1.6), P(26, Y1, ZL + 1.6)) + face(11, 23, ZR - 0.4, ZR + 1.4) + keys.join("") }, body.g);
  box(g, 3, Y1 - 1, X1 - 3, Y1 + 4, 1.4, 0.6, 58, 60.5);
  box(g, 5, Y1 - 1, X1 - 5, Y1 + 6, 1.4, 0.6, ZL - 1.6, ZL);

  // the moving paper: cheque on the ledge, receipt out of the lower slot
  const chq = solid(g), rcp = solid(g), mark = mk("path", { class: "nf lo" }, chq.g);
  chq.sil.classList.add("hi");
  const p = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const L = lerp(17, 1.2, v), R = lerp(0.8, 20 * len, clamp((v - 0.25) / 0.75, 0, 1));
    const [co, ci] = rings(8, Y1 - 0.5, 26, Y1 + L, 0.6, 0.3);
    put(chq, prism(P, front, co, ci, ZL, ZL + 0.7));
    mark.setAttribute("d", L > 6 ? seg(P(11, Y1 + L - 3, ZL + 0.7), P(19, Y1 + L - 3, ZL + 0.7)) : "");
    const [ro, ri] = rings(12, Y1 - 0.5, 22, Y1 + R, 0.5, 0.2);
    put(rcp, prism(P, front, ro, ri, ZR, ZR + 0.6));
    const on = v > 0.6;
    chq.sil.classList.toggle("hi", !on);
    rcp.sil.classList.toggle("hi", on);
  }

  let active = false;
  const B = register(stage, (dt) => {
    const moving = stepS(p, dt);
    draw(p.x);
    return moving;
  });
  bag.add(B.unregister);

  function move([sx]) {
    active = true;
    p.t = clamp((sx - 110) / 140, 0, 1);
    read.textContent = "£ " + Math.round(p.t * 480);
    B.wake();
  }
  function leave() { active = false; p.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  draw(REST);
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { len = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "chequeclearing",
  means: "A cheque deposit machine: the pointer feeds the cheque into its slot and the receipt grows out of the slot below.",
  rules: [3, 4, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[140, 170], [200, 160], [242, 149], null],
  mount,
});
