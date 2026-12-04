// UNIX秒を時刻（HH:mm:ss）にする
export const formatTime = (sec) => new Date(sec * 1000).toLocaleTimeString("ja-JP", { hour12: false });
