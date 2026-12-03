// evaluate/zone.go
package evaluate

import (
	"math"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
)

// 30m四方を10m四方の3×3区画に分ける．区画の番号は zy*3+zx（zxは西→東，zyは南→北）
const (
	zoneSide  = 3
	zoneCount = zoneSide * zoneSide
	zoneSizeM = 10.0
)

func zoneOf(x, y float64) int {
	index := func(v float64) int { return min(max(int(math.Floor((v+15)/zoneSizeM)), 0), zoneSide-1) }
	return index(y)*zoneSide + index(x)
}

// bestZone は区画ごとの確率の合計が最大の区画を返す
func bestZone(bel []float64, g estimator.Grid) int {
	var sum [zoneCount]float64
	for i, b := range bel {
		sum[zoneOf(g.Center(i))] += b
	}
	best := 0
	for z := range sum {
		if sum[z] > sum[best] {
			best = z
		}
	}
	return best
}

// ZoneScore は区画の正解率．Confusion は [正解の区画][推定の区画] の秒数
type ZoneScore struct {
	Accuracy  Num                       `json:"accuracy"`
	Adjacent  Num                       `json:"adjacent"` // 隣の区画まで許す正解率
	Kappa     Num                       `json:"kappa"`
	Confusion [zoneCount][zoneCount]int `json:"confusion"`
}

// scoreZones は [正解の区画, 推定の区画] の組から正解率とκ係数を求める
func scoreZones(pairs [][2]int) ZoneScore {
	var s ZoneScore
	var truth, est [zoneCount]float64
	hit, near := 0.0, 0.0
	for _, p := range pairs {
		s.Confusion[p[0]][p[1]]++
		truth[p[0]]++
		est[p[1]]++
		dx, dy := p[0]%zoneSide-p[1]%zoneSide, p[0]/zoneSide-p[1]/zoneSide
		if p[0] == p[1] {
			hit++
		}
		if max(dx, -dx) <= 1 && max(dy, -dy) <= 1 {
			near++
		}
	}
	n := float64(len(pairs))
	chance := 0.0 // 偶然に一致する割合
	for z := range truth {
		chance += truth[z] / n * est[z] / n
	}
	s.Accuracy, s.Adjacent = Num(hit/n), Num(near/n)
	s.Kappa = Num((hit/n - chance) / (1 - chance))
	return s
}
