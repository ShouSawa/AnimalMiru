import { useEffect, useRef } from "react";
import styles from "./EstimateLayer.module.css";
import { FIELD_SIZE_M, NX, toPosition } from "./geometry";

// 存在確率 mapQ を赤の濃淡（不透明度 = q/255）で重ねる。60×60のcanvasを地図いっぱいに拡大して表示する。
// 赤い点は推定位置 point（{ x, y }[m]）、破線の円は90%の確率が入る範囲 circle（{ x, y, radius }[m]）。無いものは描かない
export default function EstimateLayer({ mapQ, point, circle }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, NX, NX);
    if (!mapQ) return;
    const image = ctx.createImageData(NX, NX);
    mapQ.forEach((q, i) => {
      // セル (ix, iy) は iy が南から北へ増えるので、上が北になるよう行を 59-iy にする
      const p = ((NX - 1 - Math.floor(i / NX)) * NX + (i % NX)) * 4;
      image.data[p] = 255;
      image.data[p + 3] = q;
    });
    ctx.putImageData(image, 0, 0);
  }, [mapQ]);

  const diameterPct = circle ? ((2 * circle.radius) / FIELD_SIZE_M) * 100 : 0;

  return (
    <div className={styles.layer}>
      <canvas ref={canvasRef} className={styles.canvas} width={NX} height={NX} />
      {circle && (
        <div
          className={styles.radius}
          style={{ ...toPosition(circle.x, circle.y), width: `${diameterPct}%`, height: `${diameterPct}%` }}
        />
      )}
      {point && <div className={styles.point} style={toPosition(point.x, point.y)} />}
    </div>
  );
}
