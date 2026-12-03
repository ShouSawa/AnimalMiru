// evaluate/run.go
package evaluate

import (
	"fmt"
	"slices"
)

// Result は比較の結果．Pooled は2試行以上ある config_id ごとのまとめ
type Result struct {
	Trials []Report `json:"trials"`
	Pooled []Report `json:"pooled"`
}

// Run は各試行を計算し，パラメータが混ざらないように config_id ごとにもまとめる
func Run(inputs []Input) Result {
	result := Result{Trials: []Report{}, Pooled: []Report{}}
	groups := map[int][]run{}
	var configIDs []int
	for _, in := range inputs {
		r := replay(in)
		rep := report(in.Trial.Title, []run{r})
		rep.Rows = r.secs
		result.Trials = append(result.Trials, rep)
		if !slices.Contains(configIDs, in.Trial.ConfigID) {
			configIDs = append(configIDs, in.Trial.ConfigID)
		}
		groups[in.Trial.ConfigID] = append(groups[in.Trial.ConfigID], r)
	}
	for _, id := range configIDs {
		if runs := groups[id]; len(runs) > 1 {
			result.Pooled = append(result.Pooled, report(fmt.Sprintf("全%d試行（config_id=%d）", len(runs), id), runs))
		}
	}
	return result
}
