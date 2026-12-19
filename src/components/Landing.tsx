import { useMemo, useRef, useState } from 'react'
import { demoChat } from '../lib/demo'
import { computeRecap } from '../lib/stats'
import { Receipt } from './Receipt'

const GUIDES = {
  WhatsApp: [
    'Open the group chat and tap its name at the top.',
    'Scroll down and tap Export Chat.',
    'Choose Without Media. It is faster and the stats are the same.',
    'Save the .zip (iPhone) or .txt (Android) and drop it here.',
  ],
  Instagram: [
    'Go to Settings → Accounts Center → Your information and permissions.',
    'Tap Download your information → Some of your information → Messages.',
    'Set the format to JSON and media quality to Low, then create the files.',
    'Instagram emails you when it is ready (this can take a while). Drop the whole .zip here.',
  ],
  GroupMe: [
    'Open web.groupme.com and click your profile picture.',
    'Choose Export My Data and pick the chats you want.',
    'Download the .zip when it is ready and drop it here.',
  ],
  Telegram: [
    'Open the chat in Telegram Desktop.',
    'Click ⋮ → Export chat history and uncheck photos and videos.',
    'Set the format to Machine-readable JSON.',
    'Drop the result.json file here.',
  ],
} as const

type Guide = keyof typeof GUIDES

interface Props {
  onFiles: (files: File[]) => void
  onDemo: () => void
  error: string | null
  busy: boolean
}

export function Landing({ onFiles, onDemo, error, busy }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [guide, setGuide] = useState<Guide>('WhatsApp')
  const sample = useMemo(() => {
    const chat = demoChat()
    return computeRecap(chat, chat.messages.at(-1)!.time.getFullYear())
  }, [])

  return (
    <div className="landing">
      <header className="topbar">
        <span className="wordmark">receipts</span>
        <a className="topbar-link" href="https://github.com/sahilchess/receipts">source</a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">for group chats</p>
          <h1>
            Your group chat’s year, <em>itemized.</em>
          </h1>
          <p className="lede">
            Who yapped the most, who only shows up after midnight, which emoji carried the year, and the day the chat lost
            its mind. Drop in an export and get the receipts.
          </p>

          <div
            className={`drop ${dragging ? 'is-dragging' : ''} ${busy ? 'is-busy' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files])
            }}
          >
            <input
              ref={input}
              type="file"
              accept=".zip,.txt,.json"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) onFiles([...e.target.files])
                e.target.value = ''
              }}
            />
            {busy ? (
              <p className="drop-main">Reading your chat…</p>
            ) : (
              <>
                <p className="drop-main">Drop your chat export here</p>
                <p className="drop-sub">WhatsApp, Instagram, GroupMe or Telegram · .zip, .txt or .json</p>
                <button className="btn" onClick={() => input.current?.click()}>
                  Choose file
                </button>
              </>
            )}
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <p className="hero-actions">
            <button className="link" onClick={onDemo}>
              No export handy? Try a sample chat →
            </button>
          </p>

          <p className="privacy">
            <strong>Nothing gets uploaded.</strong> Your chat is read by your own browser and forgotten when you close
            the tab. No accounts, no servers, no tracking.
          </p>
        </div>

        <div className="hero-receipt" aria-hidden="true">
          <Receipt recap={sample} className="tilted" />
        </div>
      </section>

      <section className="guide" id="how">
        <h2>How to get your export</h2>
        <div className="tabs" role="tablist">
          {(Object.keys(GUIDES) as Guide[]).map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={guide === g}
              className={`tab ${guide === g ? 'is-active' : ''}`}
              onClick={() => setGuide(g)}
            >
              {g}
            </button>
          ))}
        </div>
        <ol className="steps">
          {GUIDES[guide].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="faq">
        <div>
          <h3>Is it safe to drop my chats in here?</h3>
          <p>
            Yes. Everything happens on your device. The site has no backend to send anything to, so your messages never
            leave your browser. You can even turn off your wifi after the page loads.
          </p>
        </div>
        <div>
          <h3>What about iMessage?</h3>
          <p>Apple doesn’t let you export iMessage chats, so it isn’t supported yet.</p>
        </div>
        <div>
          <h3>My chat goes back years.</h3>
          <p>You can switch between years, or look at all time, on the last slide.</p>
        </div>
      </section>

      <footer className="footer">
        made by <a href="https://github.com/sahilchess">sahil</a> · no data leaves your device
      </footer>
    </div>
  )
}
