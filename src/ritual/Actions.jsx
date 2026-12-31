import { hints, labels } from "../content/ritual.js"
import { Action, Icon } from "../ui/Controls.jsx"

export default function Actions({ scene, sound, armed, hasWishes, onWrite }) {
  const { phase, simulated, finished, reset } = scene
  const idle = phase === "idle"
  const remindSound = !sound.enabled && scene.start - scene.now <= 60000
  const soundLabel = labels.sound(sound.enabled)

  const showSoundToggle = armed || remindSound

  return <>
    <div className="actions flex items-center justify-center">
      {(idle || finished) && <Action id="primary" icon={idle ? "play" : "return"} onClick={scene.simulate}>
        {idle ? labels.simulate : labels.replay}
      </Action>}
      {idle ? <Action id="secondary" icon="pen" onClick={onWrite} aria-haspopup="dialog">{labels.write}</Action>
        : finished || simulated ? <Action id="secondary" icon="close" onClick={() => reset()}>{finished ? labels.back : labels.exit}</Action>
        : <Action id="secondary" icon={sound.enabled ? "speaker" : "muted"} onClick={sound.toggle}>{soundLabel}</Action>}
    </div>
    <div className="hint flex items-center justify-center" id="hint" key={phase}>
      {idle ? <>
        <span aria-live="polite">{remindSound ? hints.soon : hasWishes ? hints.saved : hints.idle}</span>
        <button type="button" id="preview" className="inline-flex items-center"
          onClick={showSoundToggle ? sound.toggle : () => sound.enable(true)}>
          <Icon name="ring" />{showSoundToggle ? soundLabel : labels.preview}
        </button>
      </> : phase === "prepare" && !sound.enabled ? hints.silentPrepare
        : finished && simulated ? hints.demoDone : hints[phase]}
    </div>
  </>
}
