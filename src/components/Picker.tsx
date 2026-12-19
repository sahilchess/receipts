import { n, platformName } from '../lib/format'
import type { Chat } from '../lib/types'

interface Props {
  chats: Chat[]
  onPick: (chat: Chat) => void
  onBack: () => void
}

export function Picker({ chats, onPick, onBack }: Props) {
  return (
    <div className="picker">
      <header className="topbar">
        <button className="wordmark as-button" onClick={onBack}>
          receipts
        </button>
      </header>
      <h1>
        Found {chats.length} chats. <em>Which one?</em>
      </h1>
      <ul className="chat-list">
        {chats.map((c, i) => {
          const people = new Set(c.messages.map((m) => m.authorId)).size
          return (
            <li key={i}>
              <button onClick={() => onPick(c)}>
                <span className="chat-title">{c.title}</span>
                <span className="chat-meta">
                  {n(c.messages.length)} messages · {people} {people === 1 ? 'person' : 'people'} ·{' '}
                  {platformName[c.platform]}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
