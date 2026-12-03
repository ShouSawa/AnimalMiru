import styles from "./CompareArea.module.css";
import Table from "./Table";
import { percent } from "./format";

// サーバーの区画の番号順（南の段から、西→東）
const ZONES = ["南西", "南", "南東", "西", "中央", "東", "北西", "北", "北東"];

// 正解率は、推定が1秒も無い試行も不一致として数える
const matched = (directions, truth, est) => {
  const hit = directions.filter((d) => d[truth] === d[est]).length;
  return `${percent(hit / directions.length)}（${hit} / ${directions.length}試行）`;
};

// 実用上の指標（侵入・退出方向と、3×3区画の混同行列）
export default function PracticalSection({ report }) {
  const { directions, methods } = report;
  return (
    <div className={styles.section}>
      <div className={styles.heading}>侵入方向と退出方向</div>
      <Table
        head={["指標", "正解率"]}
        rows={[
          ["侵入方向", matched(directions, "entry_true", "entry_est")],
          ["退出方向", matched(directions, "exit_true", "exit_est")],
        ]}
      />
      <Table
        head={["試行", "侵入（正解）", "侵入（推定）", "退出（正解）", "退出（推定）"]}
        rows={directions.map((d) => [d.title, d.entry_true, d.entry_est || "—", d.exit_true, d.exit_est || "—"])}
      />

      <div className={styles.heading}>区画の混同行列（提案手法、秒数）</div>
      <Table
        head={["正解＼推定", ...ZONES]}
        rows={methods[0].zone.confusion.map((row, i) => [ZONES[i], ...row])}
      />
    </div>
  );
}
