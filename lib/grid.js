import { Box2, MathUtils } from 'three/webgpu';

// Fills a size x size grid with random blocks.
// Squares carry a signal flag on top, rectangles get a plain cap.
export function createGrid(size, flagCount, colorCount) {
  const blocks = [];
  const occupied = Array.from({ length: size }, () => Array(size).fill(-1));
  const maxBlockSize = { x: MathUtils.randInt(1, 5), y: 0 };
  maxBlockSize.y = maxBlockSize.x;

  const squareChance = 0.5;
  let px = 0;
  let py = 0;

  while (py < size) {
    while (px < size) {
      // widest free run on this row
      let maxW = 0;
      const end = Math.min(size, px + maxBlockSize.x);
      for (let i = px; i < end; i++) {
        if (occupied[i][py] !== -1) break;
        maxW++;
      }
      if (maxW === 0) {
        px++;
        continue;
      }

      const isSquare = Math.random() < squareChance;
      const sx = MathUtils.randInt(1, maxW);
      const sy = isSquare ? sx : MathUtils.randInt(1, maxBlockSize.y);
      const id = blocks.length;

      blocks.push({
        box: new Box2().set({ x: px, y: py }, { x: px + sx, y: py + sy }),
        flag: isSquare ? MathUtils.randInt(0, flagCount - 1) : -1,
        colorIndex: MathUtils.randInt(0, colorCount - 1),
        rotation: isSquare ? 0 : MathUtils.randInt(0, 1) * Math.PI,
        height: 1,
      });

      const endX = Math.min(size, px + sx);
      const endY = Math.min(size, py + sy);
      for (let i = px; i < endX; i++) {
        for (let j = py; j < endY; j++) occupied[i][j] = id;
      }
      px += sx;
    }
    py++;
    px = 0;

    // max sizes can change after every row, which groups big and small blocks
    if (Math.random() > 0.8) {
      maxBlockSize.x = Math.random() > 0.5 ? 2 : 5;
      maxBlockSize.y = Math.random() > 0.5 ? 2 : 5;
    }
  }

  return blocks;
}
