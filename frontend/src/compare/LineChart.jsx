import ChartFrame from "./ChartFrame";

// series は { label, color, dashed, points: [[x, y]] } の配列。y が null の点は描かない。
// 点にカーソルを合わせると値を表示する
export default function LineChart({ series, ...frame }) {
  return (
    <ChartFrame {...frame} legend={series}>
      {(x, y) =>
        series.map((s) => {
          const points = s.points.filter(([, v]) => v !== null);
          return (
            <g key={s.label}>
              <polyline
                points={points.map(([a, b]) => `${x(a)},${y(b)}`).join(" ")}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeDasharray={s.dashed ? "5 3" : undefined}
              />
              {points.map(([a, b]) => (
                <circle key={a} cx={x(a)} cy={y(b)} r="4" fill="transparent">
                  <title>{`${s.label}: (${Number(a.toFixed(2))}, ${Number(b.toFixed(3))})`}</title>
                </circle>
              ))}
            </g>
          );
        })
      }
    </ChartFrame>
  );
}
