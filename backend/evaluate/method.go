// evaluate/method.go
package evaluate

import "math"

// Method は推定手法1つの成績（推定がある秒について）
type Method struct {
	Name     string    `json:"name"`
	Error    Stats     `json:"error"`
	MeanIG   Num       `json:"mean_ig"`
	Zone     ZoneScore `json:"zone"`
	CDFSaved []Num     `json:"cdf_saved"` // 分母は推定がある秒
	CDFAll   []Num     `json:"cdf_all"`   // 分母は正解区間の全秒（推定が無い秒は誤差∞とみなす）
}

// guess は1秒の推定位置，情報量の利得，区画
type guess struct {
	x, y, ig Num
	zone     int
}

var methods = []struct {
	name string
	of   func(s Second) guess
}{
	{"提案（mean）", func(s Second) guess { return guess{s.MeanX, s.MeanY, s.IG, s.ZoneEst} }},
	{"提案（est）", func(s Second) guess { return guess{s.EstX, s.EstY, s.IG, s.ZoneEst} }},
	{"中心と答える", func(s Second) guess { return guess{0, 0, 0, zoneOf(0, 0)} }},
	{"視野の重心", func(s Second) guess {
		return guess{s.CentroidX, s.CentroidY, none, zoneOf(float64(s.CentroidX), float64(s.CentroidY))}
	}},
	{"予測なし（mean）", func(s Second) guess { return guess{s.NpMeanX, s.NpMeanY, s.NpIG, s.NpZone} }},
	{"予測なし（est）", func(s Second) guess { return guess{s.NpEstX, s.NpEstY, s.NpIG, s.NpZone} }},
}

// CDF の横軸は 0〜15m を 0.25m 刻み
const (
	cdfStepM = 0.25
	cdfSteps = 61
)

// scoreMethods は手法ごとの成績を返す．saved は正解区間内で推定がある行，total は正解区間の秒数
func scoreMethods(saved []Second, total int) []Method {
	result := make([]Method, len(methods))
	for m, method := range methods {
		var errs, gains []float64
		var pairs [][2]int
		for _, s := range saved {
			g := method.of(s)
			errs = append(errs, math.Hypot(float64(g.x-s.GX), float64(g.y-s.GY)))
			gains = append(gains, float64(g.ig))
			pairs = append(pairs, [2]int{s.ZoneTrue, g.zone})
		}
		result[m] = Method{Name: method.name, Error: summarizeValues(errs), MeanIG: Num(mean(gains)), Zone: scoreZones(pairs)}
		for i := 0; i < cdfSteps; i++ {
			within := 0
			for _, e := range errs {
				if e <= float64(i)*cdfStepM {
					within++
				}
			}
			result[m].CDFSaved = append(result[m].CDFSaved, Num(float64(within)/float64(len(errs))))
			result[m].CDFAll = append(result[m].CDFAll, Num(float64(within)/float64(total)))
		}
	}
	return result
}
