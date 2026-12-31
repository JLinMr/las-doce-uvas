import { labels } from "../content/ritual.js"
import { countdownTime, leadTime, quarterOffsets, ringInterval } from "../ritual/time.js"
import { Modal } from "./Controls.jsx"

// 用同一个零点换算钟面时间，避免说明与实际铃声各维护一张时间表。
const clockAt = offset => new Date(offset).toISOString().slice(11, 19)
const quarterSeconds = (quarterOffsets[1] - quarterOffsets[0]) / 1000

function Milestone({ offset, title, children }) {
  return <div>
    <dt><time>{clockAt(offset)}</time>{title}</dt>
    <dd>{children}</dd>
  </div>
}

function Sources() {
  return <details className="mt-3 text-sm">
    <summary className="cursor-pointer rounded-sm py-1 text-gold">跨年习俗与钟声来源</summary>
    <p className="mt-2 text-sm">
      在西班牙，人们跟着零点的十二声钟响吃葡萄，为新一年的每个月讨个好彩头。把愿望写进葡萄，是这里留给你的小仪式。
      <br />
      <a href="https://www.spain.info/en/discover-spain/new-years-eve-spain/" target="_blank" rel="noopener noreferrer">西班牙跨年习俗</a>
      {" · "}
      <a href="https://www.madridcitytourism.com/en/whats-on/new-years-eve-party-puerta-sol" target="_blank" rel="noopener noreferrer">马德里太阳门广场</a>
    </p>
    <p className="mt-3 text-sm">
      本页的<a href="https://commons.wikimedia.org/wiki/File:Samariter_Church_Bell_I_(Es).ogg" target="_blank" rel="noopener noreferrer">大钟</a>
      和<a href="https://commons.wikimedia.org/wiki/File:Samariter_Church_Bell_III_(b).ogg" target="_blank" rel="noopener noreferrer">准备铃</a>
      由 Pete w. View 在柏林 Samariterkirche 录制，原录音发布于 Wikimedia Commons。
      两段录音经剪切、转单声道、调音量及淡入淡出，剪辑版沿用原许可
      {" "}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>。
      <a href="/audio/credits.txt" target="_blank" rel="noopener noreferrer">录音说明</a>
    </p>
  </details>
}

export function Instructions({ open, onClose }) {
  return <Modal id="instructions" title="跟着钟声迎新年" open={open} onClose={onClose}>
    <p><strong>一颗葡萄，代表新年的一个月。</strong>点开读祝福，或点<span className="whitespace-nowrap">「{labels.write}」</span>，给未来的自己留句话。</p>
    <p className="mt-3">默认按本地时间跨年。想换城市，点右上角的时钟。<strong>开启声音</strong>后，请留在这个页面。</p>
    <dl className="ritual-timeline" aria-label="跨年时间表">
      <Milestone offset={-leadTime} title={labels.simulate}>
        从这一刻开始，等第一声准备铃。
      </Milestone>
      <Milestone offset={quarterOffsets[0]} title="四声准备铃">
        每 {quarterSeconds} 秒一声，<time>{clockAt(quarterOffsets[quarterOffsets.length - 1])}</time> 响第四声。
      </Milestone>
      <Milestone offset={-countdownTime} title={`倒数 ${countdownTime / 1000} 秒`}>
        默念你的新年愿望。
      </Milestone>
      <Milestone offset={0} title="十二声钟响">
        每 {ringInterval / 1000} 秒一响，屏幕上就少一颗葡萄。
      </Milestone>
    </dl>
    <p className="flex flex-wrap">
      <span>零点一到，我们一起吃第一颗葡萄。</span>
      <span>慢慢嚼，不用赶。</span>
    </p>
    <Sources />
    <button id="understood" className="action primary mt-4 w-full font-semibold" onClick={onClose}>知道了</button>
  </Modal>
}
