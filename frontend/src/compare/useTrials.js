import { useEffect, useState } from "react";

const STORAGE_KEY = "animalMiru.compareTrials";

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

// 比較する試行の一覧。ブラウザに保存して、次に開いたときも使えるようにする
export default function useTrials() {
  const [trials, setTrials] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trials));
    } catch {
      // ストレージが使えない環境では保存をあきらめる
    }
  }, [trials]);

  return [trials, setTrials];
}
