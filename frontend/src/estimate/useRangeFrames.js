import { useEffect, useState } from "react";
import { fetchFrames } from "./api";
import { cellIndexAt } from "./geometry";

// range（{ from, to }: UNIX秒の整数）の計算済みの推定結果から、各秒の推定位置（mean）のセル
// { ts, cell } を ts の昇順で返す。range が null のときは空配列
export default function useRangeFrames(range) {
  const [frames, setFrames] = useState([]);
  const from = range?.from;
  const to = range?.to;

  useEffect(() => {
    if (from === undefined) return;
    // 範囲を素早く切り替えたとき、古いリクエストの結果で上書きしないようにする
    let ignore = false;
    fetchFrames(from, to, false)
      .then((f) => {
        if (!ignore) setFrames(f.map(({ ts, mean_x, mean_y }) => ({ ts, cell: cellIndexAt(mean_x, mean_y) })));
      })
      .catch((err) => console.error("経路用の推定結果の取得失敗:", err));
    return () => {
      ignore = true;
    };
  }, [from, to]);

  return from === undefined ? [] : frames;
}
