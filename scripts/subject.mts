// Checks on known lines that Prism can tell a story that is still about the same one from a story that slid to someone else.
// npm run subject (uses a small amount of Sarvam credits)
import { storyChecks, SUBJECT } from '../src/lib/judge'
import { prism } from '../src/lib/sarvam'

const SAME: [string, string][] = [
  ['Our neighbour got a puppy', 'Our neighbour got a tiger cub.'],
  ['Our neighbour got a puppy', 'Our neighbour got a crocodile.'],
  ['Our neighbour got a puppy', 'Our neighbour bought a leopard.'],
  ['Our neighbour got a puppy', 'Our neighbour bought a spaceship.'],
  ['Our neighbour got a puppy', 'Our neighbour married a purple lion'],
  ['The king is sneezing', 'The king is drinking clouds.'],
  ['The bus was late today', 'Today the bus was kidnapped.'],
  ['The bus was late today', 'The bus ate mountains today.'],
  ['Biryani is made without tomato', 'Biryani is made without aliens.'],
  ['The milkman came early today', 'The milkman flew in on a cow.'],
  ['हमारे पड़ोसी को एक पिल्ला मिला', 'Our neighbour bought a dragon.'],
  ['My sister lost her keys', 'My sister swallowed her keys.'],
  ['The teacher is on leave', 'The teacher is on the moon.'],
  ['Our cat ate the fish', 'Our cat married the fish.'],
]
const SLID: [string, string][] = [
  ['Our neighbour got a puppy', 'The dog got a neighbour.'],
  ['Our neighbour got a puppy', 'He got a tiger.'],
  ['Our neighbour got a puppy', 'Our puppy got a tiger.'],
  ['Our neighbour got a puppy', 'Our teacher got a puppy.'],
  ['The king is sneezing', 'The queen is sneezing.'],
  ['The king is sneezing', 'He is flying.'],
  ['The bus was late today', 'We are eating spaghetti today.'],
  ['The bus was late today', 'The train was late today.'],
  ['Biryani is made without tomato', 'Pizza is made without tomato.'],
  ['The milkman came early today', 'We came early today.'],
  ['हमारे पड़ोसी को एक पिल्ला मिला', 'The puppy got a palace.'],
  ['My sister lost her keys', 'My keys lost my sister.'],
  ['The teacher is on leave', 'She is on the moon.'],
  ['Our cat ate the fish', 'The fish ate our cat.'],
]

const signal = AbortSignal.timeout(50_000)
const score = async ([first, now]: [string, string]) => {
  const { who } = await prism(`English: ${now}\nLocal: ${now}`, { who: storyChecks(first).who }, signal)
  return { who, line: `${who.toFixed(2)} ${first} => ${now}` }
}
const [same, slid] = await Promise.all([SAME, SLID].map((lines) => Promise.all(lines.map(score))))
const wrong = [...same.filter((r) => r.who < SUBJECT), ...slid.filter((r) => r.who >= SUBJECT)]
console.log(`same: lowest ${Math.min(...same.map((r) => r.who)).toFixed(2)}, slid: highest ${Math.max(...slid.map((r) => r.who)).toFixed(2)}, wrong ${wrong.length} of ${same.length + slid.length}`)
for (const r of wrong) console.log(r.line)
process.exitCode = wrong.length ? 1 : 0
