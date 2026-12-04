// evaluate/second.go
package evaluate

// Second は1秒1行の評価表の1行．値が無い項目は NaN（JSONでは null），区画が無いときは −1
type Second struct {
	K        int   `json:"k"`  // 開始から何秒目の窓か（負は開始前）
	Ts       int64 `json:"ts"` // 窓の開始時刻（UNIX秒）
	Tau      Num   `json:"tau"`
	Inside   bool  `json:"inside"` // 正解経路の時間内
	Saved    bool  `json:"saved"`  // 推定がある（active=true の秒）
	GX       Num   `json:"gx"`
	GY       Num   `json:"gy"`
	NCover   int   `json:"n_cover"`
	DirX     Num   `json:"dir_x"`
	DirY     Num   `json:"dir_y"`
	Speed    Num   `json:"speed"`
	EstX     Num   `json:"est_x"`
	EstY     Num   `json:"est_y"`
	MeanX    Num   `json:"mean_x"`
	MeanY    Num   `json:"mean_y"`
	Radius90 Num   `json:"radius90"`
	Entropy  Num   `json:"entropy"`
	ErrEst   Num   `json:"err_est"`
	ErrMean  Num   `json:"err_mean"`
	U        Num   `json:"u"`   // est から正解までの距離の円に入る確率
	P1m      Num   `json:"p1m"` // 正解から1m以内の確率
	IG       Num   `json:"ig"`  // 一様に対する情報量の利得[bit]
	LS       Num   `json:"ls"`  // 正解セルの驚き −log2 bel[bit]
	ZoneTrue int   `json:"zone_true"`
	ZoneEst  int   `json:"zone_est"`
	// 比較対象（ベースライン）
	CentroidX Num `json:"centroid_x"`
	CentroidY Num `json:"centroid_y"`
	NpEstX    Num `json:"nopred_est_x"`
	NpEstY    Num `json:"nopred_est_y"`
	NpMeanX   Num `json:"nopred_mean_x"`
	NpMeanY   Num `json:"nopred_mean_y"`
	NpIG      Num `json:"nopred_ig"`
	NpZone    int `json:"nopred_zone"`
	// 確率地図（0〜255）．正解区間内で推定がある秒だけに入れる
	MapQ   []int `json:"map_q,omitempty"`
	NpMapQ []int `json:"nopred_map_q,omitempty"`

	uniform float64 // 一様な信念での正解から1m以内の確率
}

// newSecond は値がまだ無い行を作る
func newSecond(k int, ts int64, tau float64) Second {
	return Second{
		K: k, Ts: ts, Tau: Num(tau),
		GX: none, GY: none, DirX: none, DirY: none, Speed: none,
		EstX: none, EstY: none, MeanX: none, MeanY: none, Radius90: none, Entropy: none,
		ErrEst: none, ErrMean: none, U: none, P1m: none, IG: none, LS: none,
		ZoneTrue: -1, ZoneEst: -1, NpZone: -1,
		CentroidX: none, CentroidY: none, NpEstX: none, NpEstY: none, NpMeanX: none, NpMeanY: none, NpIG: none,
	}
}
