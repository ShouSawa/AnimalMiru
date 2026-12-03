// evaluate/types.go

// Package evaluate は正解経路と推定経路を比較する．生データから推定をメモリ上で再計算し，DBには何も書かない
package evaluate

import (
	"encoding/json"
	"math"

	"github.com/ShouSawa/AnimalMiru/backend/estimator"
	"github.com/ShouSawa/AnimalMiru/backend/samples"
)

// Num はJSONで NaN と無限大（値が無いこと）を null にする数値
type Num float64

// MarshalJSON は有限でない値を null にする
func (n Num) MarshalJSON() ([]byte, error) {
	if !finite(float64(n)) {
		return []byte("null"), nil
	}
	return json.Marshal(float64(n))
}

func finite(v float64) bool { return !math.IsNaN(v) && !math.IsInf(v, 0) }

var none = Num(math.NaN())

// Trial は比較1回分の条件
type Trial struct {
	Title     string `json:"title"`
	RouteID   int    `json:"route_id"`
	ConfigID  int    `json:"config_id"`
	Start     int64  `json:"start"`      // 正解経路の 0:00 にあたる時刻（UNIX秒）
	MarginSec int    `json:"margin_sec"` // 前後に加える「誰もいない区間」の秒数
}

// Input は1試行の計算に必要なもの．Rows は RowRange の範囲を node_timestamp の昇順に並べたもの
type Input struct {
	Trial     Trial
	Waypoints [][3]int // [ix, iy, 開始からの秒] を通過順に並べたもの
	Grid      estimator.Grid
	Params    estimator.Params
	Cal       [12]estimator.SensorCal
	Rows      []samples.Row
}
