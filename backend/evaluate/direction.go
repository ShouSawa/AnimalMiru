// evaluate/direction.go
package evaluate

import "math"

const directionSec = 3 // 侵入・退出方向の推定に使う，最初と最後の推定の秒数

// Direction は1試行の侵入方向と退出方向（東・北・西・南）．推定が無いときは空文字
type Direction struct {
	Title     string `json:"title"`
	EntryTrue string `json:"entry_true"`
	EntryEst  string `json:"entry_est"`
	ExitTrue  string `json:"exit_true"`
	ExitEst   string `json:"exit_est"`
}

// compass は中心から見た (x, y) の方向を返す．境目は45°
func compass(x, y float64) string {
	deg := math.Atan2(y, x) * 180 / math.Pi
	return [4]string{"東", "北", "西", "南"}[(int(math.Floor((deg+45)/90))+4)%4]
}

// direction は最初と最後の通過点の方向と，推定がある最初と最後の directionSec 秒の事後平均の方向を返す
func direction(r run) Direction {
	d := Direction{Title: r.trial.Title}
	d.EntryTrue = compass(cellCenter(r.grid, r.way[0]))
	d.ExitTrue = compass(cellCenter(r.grid, r.way[len(r.way)-1]))

	var saved []Second
	for _, s := range r.secs {
		if s.Inside && s.Saved {
			saved = append(saved, s)
		}
	}
	if len(saved) == 0 {
		return d
	}
	n := min(directionSec, len(saved))
	average := func(secs []Second) string {
		var x, y float64
		for _, s := range secs {
			x += float64(s.MeanX)
			y += float64(s.MeanY)
		}
		return compass(x/float64(len(secs)), y/float64(len(secs)))
	}
	d.EntryEst, d.ExitEst = average(saved[:n]), average(saved[len(saved)-n:])
	return d
}
