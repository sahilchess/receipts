# receipts

your group chat's year, itemized.

drop in a chat export and get the year back as a story: who yapped the most, who only shows up after midnight, the emoji that carried, the busiest day, the duo that never stops replying to each other. at the end you get a receipt you can save and post.

everything runs in your browser. there's no backend, so your messages never leave your device.

## supported exports

| app | what to drop in |
| --- | --- |
| WhatsApp | the `.zip` (iPhone) or `.txt` (Android) from **Export Chat → Without Media** |
| Instagram | the `.zip` from **Download your information → Messages**, in JSON format |
| GroupMe | the `.zip` from **Export My Data** on web.groupme.com |
| Telegram | `result.json` from **Export chat history** in Telegram Desktop (machine-readable JSON) |

if an export has more than one chat in it (Instagram and GroupMe usually do), you get to pick which one.

## what it figures out

- total messages, words, photos and active days
- leaderboard of who sent the most
- messages by hour and month, peak hour, busiest day
- awards: the yapper, the ghost, night owl, early bird, conversation starter, the novelist, one-word wonder, laugh track, double texter, emoji machine, paparazzi, speed demon, crowd favorite
- top emojis (skin tones folded together) and top words (filler words and people's names left out)
- the duo who reply to each other fastest, longest streak, longest silence
- the most reacted message, when the app exports reactions

## running it

```sh
npm install
npm run dev     # local dev server
npm test        # parser + stats tests
npm run build   # static site in dist/
```

it's a static Vite + React + TypeScript site, so it can be hosted anywhere (Vercel, Netlify, GitHub Pages).

## how it's put together

```
src/lib/parse/    one parser per app, plus zip handling and format detection
src/lib/stats.ts  turns messages into a recap for a given year
src/lib/share.ts  draws the receipt onto a canvas for the saved image
src/slides/       the story slides
src/components/   landing page, chat picker, story player, receipt
```

every parser outputs the same `Message` shape, so adding another app only means writing a new parser.
