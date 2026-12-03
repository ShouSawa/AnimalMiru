import ChartFrame from "./ChartFrame";
import { niceMax } from "./scale";
import { num } from "./format";

const COLOR = "#2a78d6";
const HALF = 0.25; // 箱と棒の半分の幅（区切りの幅を1とする）

// 区切りごとの誤差の分布。groups は { label, error: 要約 } の配列。
// box が true なら箱ひげ図（ひげは最小〜最大）、false なら中央値の棒グラフ
export default function GroupChart({ groups, box = false, ...frame }) {
  const yMax = niceMax(groups.map((g) => (box ? g.error.max : g.error.median)));
  return (
    <ChartFrame
      {...frame}
      yMax={yMax}
      xDomain={[0, groups.length]}
      xTicks={groups.map((g, i) => ({ value: i + 0.5, label: g.label }))}
    >
      {(x, y) =>
        groups.map(({ label, error: e }, i) => {
          if (!e.n) return null;
          const left = x(i + 0.5 - HALF);
          const width = x(i + 0.5 + HALF) - left;
          const center = x(i + 0.5);
          return (
            <g key={label}>
              <title>{`${label}: 中央値 ${num(e.median)} m（${e.n}秒）`}</title>
              <text x={center} y={y(box ? e.max : e.median) - 4} textAnchor="middle" fill="#666">
                {e.n}秒
              </text>
              {box ? (
                <>
                  <line x1={center} x2={center} y1={y(e.max)} y2={y(e.min)} stroke={COLOR} />
                  <rect x={left} y={y(e.q3)} width={width} height={y(e.q1) - y(e.q3)} fill="#d6e6f8" stroke={COLOR} />
                  <line x1={left} x2={left + width} y1={y(e.median)} y2={y(e.median)} stroke={COLOR} strokeWidth="3" />
                </>
              ) : (
                <rect x={left} y={y(e.median)} width={width} height={y(0) - y(e.median)} rx="2" fill={COLOR} />
              )}
            </g>
          );
        })
      }
    </ChartFrame>
  );
}
