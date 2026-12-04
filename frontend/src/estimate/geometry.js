export const FIELD_SIZE_M = 30; // 地図の一辺（-15m〜15m）
export const NX = 60; // 格子の1辺のセル数
export const CELL = 0.5; // 1セルの一辺[m]

// 座標[m]（東が+x、北が+y）を地図上の位置[%]にする。地図の左端が x=-15m、上端が y=+15m
export const toLeftPct = (x) => ((x + FIELD_SIZE_M / 2) / FIELD_SIZE_M) * 100;
export const toTopPct = (y) => ((FIELD_SIZE_M / 2 - y) / FIELD_SIZE_M) * 100;
export const toPosition = (x, y) => ({ left: `${toLeftPct(x)}%`, top: `${toTopPct(y)}%` });

// 座標[m]を含むセルの番号（iy * NX + ix）。格子の外は端のセル
export const cellIndexAt = (x, y) => {
  const toCell = (m) => Math.min(Math.max(Math.floor((m + FIELD_SIZE_M / 2) / CELL), 0), NX - 1);
  return toCell(y) * NX + toCell(x);
};
