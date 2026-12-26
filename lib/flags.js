import { CanvasTexture, SRGBColorSpace } from "three/webgpu";

// International Code of Signals — letter flags A–Z
export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const K = "#0b2f55"; // was black  → PFST navy (darkest)
const B = "#0b3968"; // was blue   → dark blue
const R = "#124673"; // was red    → mid blue
const Y = "#195380"; // was yellow → light-mid blue
const W = "#1f7fd0"; // was white  → bright PFST blue (lightest)
const NOTCH = "#0b2f55"; // swallowtail cut-out on A and B → navy

// each flag is drawn in a 0..1 square, x = hoist → fly, y = top → bottom
const FLAGS = {
  A: (d) => {
    d.rect(0, 0, 1, 1, NOTCH);
    d.rect(0, 0, 0.5, 1, W);
    d.poly(
      [
        [0.5, 0],
        [1, 0],
        [0.75, 0.5],
        [1, 1],
        [0.5, 1],
      ],
      B,
    );
  },
  B: (d) => {
    d.rect(0, 0, 1, 1, NOTCH);
    d.poly(
      [
        [0, 0],
        [1, 0],
        [0.75, 0.5],
        [1, 1],
        [0, 1],
      ],
      R,
    );
  },
  C: (d) => [B, W, R, W, B].forEach((c, i) => d.rect(0, i / 5, 1, 1 / 5, c)),
  D: (d) => {
    d.rect(0, 0, 1, 1, Y);
    d.rect(0, 0.25, 1, 0.5, B);
  },
  E: (d) => {
    d.rect(0, 0, 1, 0.5, B);
    d.rect(0, 0.5, 1, 0.5, R);
  },
  F: (d) => {
    d.rect(0, 0, 1, 1, W);
    d.poly(
      [
        [0.5, 0],
        [1, 0.5],
        [0.5, 1],
        [0, 0.5],
      ],
      R,
    );
  },
  G: (d) => [Y, B, Y, B, Y, B].forEach((c, i) => d.rect(i / 6, 0, 1 / 6, 1, c)),
  H: (d) => {
    d.rect(0, 0, 0.5, 1, W);
    d.rect(0.5, 0, 0.5, 1, R);
  },
  I: (d) => {
    d.rect(0, 0, 1, 1, Y);
    d.circle(0.5, 0.5, 0.25, K);
  },
  J: (d) => {
    d.rect(0, 0, 1, 1, B);
    d.rect(0, 1 / 3, 1, 1 / 3, W);
  },
  K: (d) => {
    d.rect(0, 0, 0.5, 1, Y);
    d.rect(0.5, 0, 0.5, 1, B);
  },
  L: (d) => {
    d.rect(0, 0, 1, 1, K);
    d.rect(0, 0, 0.5, 0.5, Y);
    d.rect(0.5, 0.5, 0.5, 0.5, Y);
  },
  M: (d) => {
    d.rect(0, 0, 1, 1, B);
    d.saltire(W);
  },
  N: (d) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) d.rect(i / 4, j / 4, 0.25, 0.25, (i + j) % 2 ? W : B);
  },
  O: (d) => {
    d.poly(
      [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      Y,
    );
    d.poly(
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      R,
    );
  },
  P: (d) => {
    d.rect(0, 0, 1, 1, B);
    d.rect(1 / 3, 1 / 3, 1 / 3, 1 / 3, W);
  },
  Q: (d) => d.rect(0, 0, 1, 1, Y),
  R: (d) => {
    d.rect(0, 0, 1, 1, R);
    d.cross(Y);
  },
  S: (d) => {
    d.rect(0, 0, 1, 1, W);
    d.rect(1 / 3, 1 / 3, 1 / 3, 1 / 3, B);
  },
  T: (d) => [R, W, B].forEach((c, i) => d.rect(i / 3, 0, 1 / 3, 1, c)),
  U: (d) => {
    d.rect(0, 0, 1, 1, W);
    d.rect(0, 0, 0.5, 0.5, R);
    d.rect(0.5, 0.5, 0.5, 0.5, R);
  },
  V: (d) => {
    d.rect(0, 0, 1, 1, W);
    d.saltire(R);
  },
  W: (d) => {
    d.rect(0, 0, 1, 1, B);
    d.rect(1 / 6, 1 / 6, 2 / 3, 2 / 3, W);
    d.rect(1 / 3, 1 / 3, 1 / 3, 1 / 3, R);
  },
  X: (d) => {
    d.rect(0, 0, 1, 1, W);
    d.cross(B);
  },
  Y: (d) => {
    d.rect(0, 0, 1, 1, Y);
    for (let i = -1; i < 2; i += 0.2)
      d.poly(
        [
          [i, 0],
          [i + 0.1, 0],
          [i + 1.1, 1],
          [i + 1, 1],
        ],
        R,
      );
  },
  Z: (d) => {
    d.poly(
      [
        [0, 0],
        [1, 0],
        [0.5, 0.5],
      ],
      K,
    );
    d.poly(
      [
        [1, 0],
        [1, 1],
        [0.5, 0.5],
      ],
      B,
    );
    d.poly(
      [
        [1, 1],
        [0, 1],
        [0.5, 0.5],
      ],
      R,
    );
    d.poly(
      [
        [0, 1],
        [0, 0],
        [0.5, 0.5],
      ],
      Y,
    );
  },
};

// atlas layout: 8 x 4 cells, 26 flags + one plain white cell for untextured parts
export const COLS = 8;
export const ROWS = 4;
const CELL = 256;
const PAD = 0.06; // share of a cell left as bleed so mipmaps don't mix neighbouring flags
export const WHITE_CELL = LETTERS.length;

function painter(ctx, x, y, size) {
  const px = (u) => x + u * size;
  const py = (v) => y + v * size;
  const fill = (c) => {
    ctx.fillStyle = c;
    ctx.fill();
  };
  return {
    rect(u, v, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(px(u), py(v), w * size + 0.5, h * size + 0.5);
    },
    poly(pts, c) {
      ctx.beginPath();
      pts.forEach(([u, v], i) => (i ? ctx.lineTo(px(u), py(v)) : ctx.moveTo(px(u), py(v))));
      ctx.closePath();
      fill(c);
    },
    circle(u, v, r, c) {
      ctx.beginPath();
      ctx.arc(px(u), py(v), r * size, 0, Math.PI * 2);
      fill(c);
    },
    cross(c) {
      this.rect(0.4, 0, 0.2, 1, c);
      this.rect(0, 0.4, 1, 0.2, c);
    },
    saltire(c) {
      const t = 0.12;
      this.poly(
        [
          [0, 0],
          [t, 0],
          [1, 1 - t],
          [1, 1],
          [1 - t, 1],
          [0, t],
        ],
        c,
      );
      this.poly(
        [
          [1, 0],
          [1, t],
          [t, 1],
          [0, 1],
          [0, 1 - t],
          [1 - t, 0],
        ],
        c,
      );
    },
  };
}

export function createFlagAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = W;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  LETTERS.forEach((letter, i) => {
    const x = (i % COLS) * CELL;
    const y = Math.floor(i / COLS) * CELL;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, CELL, CELL);
    ctx.clip();
    FLAGS[letter](painter(ctx, x, y, CELL)); // full cell first, acts as bleed
    const inset = CELL * PAD;
    FLAGS[letter](painter(ctx, x + inset, y + inset, CELL - inset * 2));
    ctx.restore();
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// maps a 0..1 point inside a cell to atlas uv (canvas textures are flipped on Y)
export function cellUV(cell, u, v) {
  const cx = cell % COLS;
  const cy = Math.floor(cell / COLS);
  const pu = PAD + u * (1 - PAD * 2);
  const pv = PAD + v * (1 - PAD * 2);
  return [(cx + pu) / COLS, 1 - (cy + pv) / ROWS];
}
