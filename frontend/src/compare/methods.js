export const DEFAULT_METHOD = "提案（mean）";

// 手法ごとの説明と、1秒1行の表の行から推定位置 [x, y][m] を取り出す関数。名前はサーバーの手法名と同じ
export const METHODS = {
  "提案（mean）": {
    note: "格子ベイズフィルタの確率地図で、全セルの位置を確率で重み付けした平均。",
    positionOf: (r) => [r.mean_x, r.mean_y],
  },
  "提案（est）": {
    note: "同じ確率地図で、確率が最大のセル。",
    positionOf: (r) => [r.est_x, r.est_y],
  },
  中心と答える: {
    note: "センサを使わず、常に中心 (0, 0) と答える。何も推定しない場合の基準。",
    positionOf: () => [0, 0],
  },
  視野の重心: {
    note: "各センサの視野の重心を反応の強さで重み付けした点。確率も過去の秒も使わない。",
    positionOf: (r) => [r.centroid_x, r.centroid_y],
  },
  "予測なし（mean）": {
    note: "過去の秒を使わず、その秒の反応だけで求めた確率の平均位置。予測の効果を見る。",
    positionOf: (r) => [r.nopred_mean_x, r.nopred_mean_y],
  },
  "予測なし（est）": {
    note: "過去の秒を使わず、その秒の反応だけで求めた確率が最大のセル。",
    positionOf: (r) => [r.nopred_est_x, r.nopred_est_y],
  },
};
