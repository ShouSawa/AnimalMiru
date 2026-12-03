// evaluate/point.go
package evaluate

import "math"

// Bias は点の推定の偏り（A4，A5）
type Bias struct {
	Name     string `json:"name"`
	X        Num    `json:"x"` // 平均の誤差ベクトル
	Y        Num    `json:"y"`
	Pull     Num    `json:"pull"`      // mean(|p|−|g|)．負なら中心へ引き寄せられている
	Along    Num    `json:"along"`     // 進行方向の誤差の平均．負なら遅れている
	Cross    Num    `json:"cross"`     // 横方向の誤差の平均（左が正）
	AbsCross Num    `json:"abs_cross"` // 横方向の誤差の大きさの平均
	LagSec   Num    `json:"lag_sec"`   // −mean(along)/mean(speed)
}

// bias は偏りを求める．進行方向と横方向は停止中の秒を除く
func bias(name string, saved []Second, of func(Second) guess) Bias {
	var dx, dy, pull, along, cross, absCross, speed []float64
	for _, s := range saved {
		g := of(s)
		x, y := float64(g.x-s.GX), float64(g.y-s.GY)
		dx, dy = append(dx, x), append(dy, y)
		pull = append(pull, math.Hypot(float64(g.x), float64(g.y))-math.Hypot(float64(s.GX), float64(s.GY)))
		if s.Speed == 0 {
			continue
		}
		ux, uy := float64(s.DirX), float64(s.DirY)
		c := -uy*x + ux*y
		along = append(along, ux*x+uy*y)
		cross, absCross = append(cross, c), append(absCross, math.Abs(c))
		speed = append(speed, float64(s.Speed))
	}
	return Bias{
		Name: name, X: Num(mean(dx)), Y: Num(mean(dy)), Pull: Num(mean(pull)),
		Along: Num(mean(along)), Cross: Num(mean(cross)), AbsCross: Num(mean(absCross)),
		LagSec: Num(-mean(along) / mean(speed)),
	}
}

// DelayPoint は時刻を Δ 秒ずらして比べたときの誤差の中央値（A6）
type DelayPoint struct {
	Delta Num `json:"delta"`
	Mean  Num `json:"mean"`
	Est   Num `json:"est"`
}

const (
	delayMaxSec  = 3.0
	delayStepSec = 0.5
)

// delayCurve は推定が Δ 秒遅れていると仮定して，τ−Δ の正解と比べる
func delayCurve(runs []run) []DelayPoint {
	var curve []DelayPoint
	for delta := -delayMaxSec; delta <= delayMaxSec; delta += delayStepSec {
		var errMean, errEst []float64
		for _, r := range runs {
			for _, s := range r.secs {
				truth, ok := truthAt(r.grid, r.way, float64(s.Tau)-delta)
				if !s.Inside || !s.Saved || !ok {
					continue
				}
				errMean = append(errMean, math.Hypot(float64(s.MeanX)-truth.X, float64(s.MeanY)-truth.Y))
				errEst = append(errEst, math.Hypot(float64(s.EstX)-truth.X, float64(s.EstY)-truth.Y))
			}
		}
		curve = append(curve, DelayPoint{Num(delta), summarizeValues(errMean).Median, summarizeValues(errEst).Median})
	}
	return curve
}

// Group は条件で分けた秒の誤差の要約
type Group struct {
	Label string `json:"label"`
	Error Stats  `json:"error"`
}

// groupBy は index が返す番号ごとに value を分けて要約する
func groupBy(saved []Second, labels []string, index func(Second) int, value func(Second) Num) []Group {
	values := make([][]float64, len(labels))
	for _, s := range saved {
		i := min(index(s), len(labels)-1)
		values[i] = append(values[i], float64(value(s)))
	}
	groups := make([]Group, len(labels))
	for i, label := range labels {
		groups[i] = Group{label, summarizeValues(values[i])}
	}
	return groups
}
