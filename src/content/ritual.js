export const titles = {
  ritual: "十二颗幸运葡萄",
  newYear: "新年快乐",
  spanish: "Las doce uvas de la suerte",
}

export const labels = {
  simulate: "模拟跨年",
  write: "写下愿望",
  replay: "再来一次",
  back: "返回倒计时",
  exit: "退出模拟",
  sound: enabled => enabled ? "关闭声音" : "开启声音",
  preview: "试听钟声",
  help: "玩法说明",
}

export const cues = {
  prepare: (count, total) => count ? `准备铃 · ${count} / ${total}` : "等待准备铃",
  countdown: "跨年倒计时",
  wish: "默念你的愿望",
  month: (count, month) => `第 ${count} 声 · ${month}月`,
  celebration: "¡Feliz Año Nuevo!",
  blessing: "愿日子像葡萄一样甜",
}

export const hints = {
  idle: "点一颗葡萄，读一句祝福",
  saved: "点开葡萄，重温你的愿望",
  soon: "快到零点了，别错过钟声",
  prepare: "先听四声准备铃，零点再吃葡萄",
  silentPrepare: "等到零点，再吃第一颗葡萄",
  countdown: "零点起，每响一声，自动吃一颗",
  ring: "手里的葡萄慢慢吃，不用赶着钟声",
  done: "十二声钟响，送你十二个月的好运",
  demoDone: "模拟结束，零点见",
}
