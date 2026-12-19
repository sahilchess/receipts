import { useCallback, useMemo, useState } from 'react'
import { Landing } from './components/Landing'
import { Picker } from './components/Picker'
import { Story } from './components/Story'
import { demoChat } from './lib/demo'
import { ImportError, importFiles } from './lib/parse'
import { computeRecap, defaultYear } from './lib/stats'
import type { Chat } from './lib/types'

type View =
  | { name: 'home' }
  | { name: 'pick'; chats: Chat[] }
  | { name: 'story'; chat: Chat; year: number | null; fromYearSwitch: boolean; back?: Chat[] }

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const open = (chat: Chat, back?: Chat[]) =>
    setView({ name: 'story', chat, year: defaultYear(chat), fromYearSwitch: false, back })

  const onFiles = async (files: File[]) => {
    setBusy(true)
    setError(null)
    // Let the "reading" state paint before the heavy work starts.
    await new Promise((r) => setTimeout(r, 30))
    try {
      const chats = await importFiles(files)
      if (chats.length === 1) open(chats[0])
      else setView({ name: 'pick', chats })
    } catch (e) {
      setError(e instanceof ImportError ? e.message : 'Something went wrong reading that file. Is it a chat export?')
      console.error(e)
    } finally {
      setBusy(false)
    }
  }

  const exit = useCallback(
    () => setView((v) => (v.name === 'story' && v.back ? { name: 'pick', chats: v.back } : { name: 'home' })),
    [],
  )

  const recap = useMemo(
    () => (view.name === 'story' ? computeRecap(view.chat, view.year) : null),
    [view],
  )

  if (view.name === 'pick') {
    return <Picker chats={view.chats} onPick={(c) => open(c, view.chats)} onBack={() => setView({ name: 'home' })} />
  }

  if (view.name === 'story' && recap) {
    return (
      <Story
        key={`${view.chat.title}-${view.year}`}
        recap={recap}
        startAtEnd={view.fromYearSwitch}
        onExit={exit}
        onYear={(year) => setView({ ...view, year, fromYearSwitch: true })}
      />
    )
  }

  return <Landing onFiles={onFiles} onDemo={() => open(demoChat())} error={error} busy={busy} />
}
