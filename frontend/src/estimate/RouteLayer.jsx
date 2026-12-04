import { useEffect, useRef } from "react";
import styles from "./EstimateLayer.module.css";
import { NX } from "./geometry";

const MIN_ALPHA = 0.3; // 最も古い秒の不透明度
const MAGENTA = [255, 0, 255];

// セル (ix, iy) は iy が南から北へ増えるので、上が北になるよう行を 59-iy にする
const toColumnRow = (cell) => [cell % NX, NX - 1 - Math.floor(cell / NX)];
// セルの中心の位置（地図の左上を 0、右下を 100 とする）
const toCenter = (cell) => toColumnRow(cell).map((v) => ((v + 0.5) / NX) * 100);

// from〜to のうち ts の秒の不透明度。濃さの段階は秒数分
const alphaOf = (ts, from, to) => {
  const steps = to - from;
  const age = steps > 1 ? (Math.floor(ts) - from) / (steps - 1) : 1;
  return MIN_ALPHA + (1 - MIN_ALPHA) * age;
};

// 各秒のセルを color で塗り、時刻順に線でつなぐ。新しい秒ほど濃く、同じセルは新しい秒の色で上書きする。
// seconds は { ts, cell（セル番号） } を ts の昇順に並べたもの
export default function RouteLayer({ seconds, from, to, color = MAGENTA }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, NX, NX);
    const image = ctx.createImageData(NX, NX);
    for (const { ts, cell } of seconds) {
      const [column, row] = toColumnRow(cell);
      image.data.set([...color, Math.round(255 * alphaOf(ts, from, to))], (row * NX + column) * 4);
    }
    ctx.putImageData(image, 0, 0);
  }, [seconds, from, to, color]);

  return (
    <div className={styles.layer}>
      <canvas ref={canvasRef} className={styles.canvas} width={NX} height={NX} />
      <svg className={styles.line} viewBox="0 0 100 100" preserveAspectRatio="none">
        {seconds.slice(1).map(({ ts, cell }, i) => {
          const [x1, y1] = toCenter(seconds[i].cell);
          const [x2, y2] = toCenter(cell);
          return (
            <line key={ts} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`rgb(${color})`} strokeOpacity={alphaOf(ts, from, to)} />
          );
        })}
      </svg>
    </div>
  );
}
