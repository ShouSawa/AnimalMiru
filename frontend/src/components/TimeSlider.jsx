import styles from "./TimeSlider.module.css";
import { formatTime } from "./formatTime";

// [from, to)（UNIX秒の整数）の中の1秒を選ぶバー。置いた場所の残りの幅いっぱいに広がる
export default function TimeSlider({ from, to, value, onChange }) {
  return (
    <div className={styles.row}>
      <input
        type="range"
        className={styles.slider}
        min={from}
        max={to - 1}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className={styles.time}>{formatTime(value)}</span>
    </div>
  );
}
