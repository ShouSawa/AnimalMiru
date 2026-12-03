import styles from "./CompareArea.module.css";
import Table from "./Table";
import LineChart from "./LineChart";
import GroupChart from "./GroupChart";
import { num, percent } from "./format";

const LEVELS = [0, 0.2, 0.4, 0.6, 0.8, 1];

// 確率としての評価（B1〜B6）
export default function ProbSection({ report }) {
  const ratio = report.mean_p1m === null ? null : report.mean_p1m / report.uniform_p1m;
  const surprise = report.mean_ls === null ? null : report.mean_ls - report.mean_entropy;

  return (
    <div className={styles.section}>
      <div className={styles.heading}>確率としての評価</div>
      <Table
        head={["指標", "値"]}
        rows={[
          ["radius90 の的中率（理想は90%）", percent(report.r90_hit)],
          ["正解から1 m以内の確率（平均）", `${percent(report.mean_p1m)}（一様 ${percent(report.uniform_p1m)} の ${num(ratio, 1)}倍）`],
          ["情報量の利得 IG（平均）[bit]", num(report.mean_ig)],
          ["実際の驚き LS / エントロピー（平均）[bit]", `${num(report.mean_ls)} / ${num(report.mean_entropy)}`],
          ["差 LS − エントロピー（正なら自信過剰）[bit]", num(surprise)],
          ["順位相関 ρ（radius90 と est の誤差）", num(report.spearman_radius)],
          ["順位相関 ρ（エントロピーと est の誤差）", num(report.spearman_entropy)],
        ]}
      />
      <p className={styles.note}>LS は正解セル1個の確率から求めるため、正解の位置の誤差の分だけ大きめになります。</p>

      <div className={styles.charts}>
        <LineChart
          title="較正曲線"
          xLabel="水準 α"
          yLabel="的中率"
          xDomain={[0, 1]}
          xTicks={LEVELS.map((v) => ({ value: v, label: v }))}
          yMax={1}
          series={[
            { label: "提案手法", color: "#2a78d6", points: report.calibration },
            { label: "理想（対角線）", color: "#888", dashed: true, points: [[0, 0], [1, 1]] },
          ]}
        />
        <GroupChart title="radius90 ごとの誤差の中央値（est）" xLabel="radius90 [m]" yLabel="誤差の中央値 [m]" groups={report.by_radius} />
      </div>
      <Table
        head={["水準 α", ...report.calibration.map(([a]) => num(a))]}
        rows={[["的中率", ...report.calibration.map(([, hit]) => percent(hit))]]}
      />
    </div>
  );
}
