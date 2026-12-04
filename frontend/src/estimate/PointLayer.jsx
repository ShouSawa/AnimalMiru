import styles from "./EstimateLayer.module.css";
import { toPosition } from "./geometry";

// 座標 (x, y)[m] に推定位置の赤い点だけを置く
export default function PointLayer({ x, y }) {
  return (
    <div className={styles.layer}>
      <div className={styles.point} style={toPosition(x, y)} />
    </div>
  );
}
