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
        head={["指標", "値", "説明"]}
        rows={[
          [
            "radius90 の的中率（理想は90%）",
            percent(report.r90_hit),
            "正解位置が、est を中心とする半径 radius90 の円に入った秒の割合。90%より低いと円が小さすぎ（自信過剰）、高いと大きすぎ（慎重すぎ）。",
          ],
          [
            "正解から1 m以内の確率（平均）",
            `${percent(report.mean_p1m)}（一様 ${percent(report.uniform_p1m)} の ${num(ratio, 1)}倍）`,
            "フィルタが正解位置の周り1 mに割り振った確率。「一様」は何も分からず全セルが同じ確率の場合。大きいほどよい。",
          ],
          [
            "情報量の利得 IG（平均）[bit]",
            num(report.mean_ig),
            "1 m以内の確率が一様の何倍かを log₂ にして、秒ごとに平均した値。0は一様と同じ、1は2倍、3は8倍、負は一様より悪い。大きいほどよい。",
          ],
          [
            "実際の驚き LS / エントロピー（平均）[bit]",
            `${num(report.mean_ls)} / ${num(report.mean_entropy)}`,
            "LS は −log₂（正解セルの確率）で、正解セルの確率が低いほど大きい。エントロピーは確率の散らばりで、フィルタ自身が見込む LS の平均。",
          ],
          [
            "差 LS − エントロピー（正なら自信過剰）[bit]",
            num(surprise),
            "0に近いほど、フィルタの自己申告の不確かさが実際と合っている。正は見込みより正解に確率を置けていない（自信過剰）、負は慎重すぎる。",
          ],
          [
            "順位相関 ρ（radius90 と est の誤差）",
            num(report.spearman_radius),
            "radius90 が大きい秒ほど実際の誤差も大きいか。1に近いほど radius90 を信頼度の目安に使える。0は無関係。",
          ],
          [
            "順位相関 ρ（エントロピーと est の誤差）",
            num(report.spearman_entropy),
            "上と同じことを、エントロピーについて調べた値。",
          ],
        ].map(([label, value, explain]) => [label, value, <div className={styles.explain}>{explain}</div>])}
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
          caption="フィルタが「この円の中にいる確率は α」とする円（中心は est）に、正解が実際に入った秒の割合。対角線に近いほど確率が信頼できる。上なら円が大きすぎ（慎重すぎ）、下なら小さすぎ（自信過剰）。"
          series={[
            { label: "提案手法", color: "#2a78d6", points: report.calibration },
            { label: "理想（対角線）", color: "#888", dashed: true, points: [[0, 0], [1, 1]] },
          ]}
        />
        <GroupChart
          title="radius90 ごとの誤差の中央値（est）"
          xLabel="radius90 [m]"
          yLabel="誤差の中央値 [m]"
          groups={report.by_radius}
          caption="秒を radius90 の大きさで分けた、est の誤差の中央値。右の棒ほど高ければ、radius90 が大きいときは実際の誤差も大きく、信頼度の目安に使える。数字はその区分の秒数。"
        />
      </div>
      <Table
        head={["水準 α", ...report.calibration.map(([a]) => num(a))]}
        rows={[["的中率", ...report.calibration.map(([, hit]) => percent(hit))]]}
      />
    </div>
  );
}
