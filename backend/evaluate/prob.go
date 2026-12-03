// evaluate/prob.go
package evaluate

import (
	"math"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
)

const nearRadiusM = 1.0 // 「正解付近」とみなす半径[m]

// nearProb は (x, y) から半径 r 以内に中心があるセルの確率の合計を返す
func nearProb(bel []float64, g estimator.Grid, x, y, r float64) float64 {
	sum := 0.0
	for i, b := range bel {
		cx, cy := g.Center(i)
		if math.Hypot(cx-x, cy-y) <= r+1e-9 {
			sum += b
		}
	}
	return sum
}

// infoGain は正解付近の確率が一様な場合の何倍かを bit で返す
func infoGain(p, uniform float64) float64 {
	return math.Log2(math.Max(p, 1e-300) / uniform)
}

// addProbability は確率としての評価に使う値（B2〜B5）を行に加える
func addProbability(s *Second, g estimator.Grid, bel, noPred []float64) {
	gx, gy := float64(s.GX), float64(s.GY)
	s.uniform = nearProb(g.Uniform(), g, gx, gy, nearRadiusM)
	p1m := nearProb(bel, g, gx, gy, nearRadiusM)
	s.P1m, s.IG = Num(p1m), Num(infoGain(p1m, s.uniform))
	s.NpIG = Num(infoGain(nearProb(noPred, g, gx, gy, nearRadiusM), s.uniform))
	s.U = Num(nearProb(bel, g, float64(s.EstX), float64(s.EstY), float64(s.ErrEst)))
	s.LS = Num(-math.Log2(math.Max(bel[cellIndex(g, gx, gy)], 1e-300)))
}
