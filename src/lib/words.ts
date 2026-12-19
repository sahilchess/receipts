// Words that show up in every chat and say nothing about this one.
export const STOPWORDS = new Set(
  `a about above after again against all also am an and any are aren't as at be because been before being
  below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during
  each few for from further get got had hadn't has hasn't have haven't having he he'd he'll he's her here here's
  hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me
  more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own
  same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them
  themselves then there there's these they they'd they'll they're they've this those through to too under
  until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which
  while who who's whom why why's will with won't would wouldn't you you'd you'll you're you've your yours
  yourself yourselves im ive id ill dont cant wont didnt doesnt isnt wasnt thats whats youre theyre its
  just like yeah yes yea yep nah nope no ok okay okk kk k oh ohh ah um uh hmm lol lmao lmfao haha hahaha
  hahahaha hehe omg idk tbh rn u ur r ya yall y'all gonna wanna gotta really still even one know think
  thing things go going went come see say said want need would could also much well good now right time
  will thank thanks thx pls please sure bc cuz cause gonna lemme imma literally actually wait guys bro dude
  something anything everything someone anyone everyone getting make made way back day today tomorrow
  tonight yesterday new let gets didn didnt does doesn wouldn couldn shouldn aren isn wasn weren haven hasn
  hadn won don can't omitted media message deleted edited image video sticker audio attached file null https http www com`
    .split(/\s+/)
    .filter(Boolean),
)

const TOKEN = /[\p{L}\p{N}']+/gu
const URL = /https?:\/\/\S+|www\.\S+/gi

export function tokenize(text: string): string[] {
  return text.replace(URL, ' ').toLowerCase().match(TOKEN) ?? []
}
