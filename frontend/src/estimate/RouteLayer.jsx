import { useEffect, useRef } from "react";
import styles from "./EstimateLayer.module.css";
import { NX } from "./geometry";

const MIN_ALPHA = 0.3; // 最も古い秒の不透明度
const MAGENTA = [255, 0, 255];

// 各秒のセルを color で塗る。新しい秒ほど濃く、同じセルは新しい秒の色で上書きする。
// seconds は { ts, cells（セル番号の配列） } を ts の昇順に並べたもの。濃さの段階は from〜to の秒数分
export default function RouteLayer({ seconds, from, to, color = MAGENTA }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, NX, NX);
    const image = ctx.createImageData(NX, NX);
    const steps = to - from;
    for (const { ts, cells } of seconds) {
      const age = steps > 1 ? (Math.floor(ts) - from) / (steps - 1) : 1;
      const alpha = Math.round(255 * (MIN_ALPHA + (1 - MIN_ALPHA) * age));
      for (const i of cells) {
        // セル (ix, iy) は iy が南から北へ増えるので、上が北になるよう行を 59-iy にする
        const p = ((NX - 1 - Math.floor(i / NX)) * NX + (i % NX)) * 4;
        image.data.set([...color, alpha], p);
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [seconds, from, to, color]);

  return (
    <div className={styles.layer}>
      <canvas ref={canvasRef} className={styles.canvas} width={NX} height={NX} />
    </div>
  );
}
