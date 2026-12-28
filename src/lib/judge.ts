import { prism } from './sarvam'

const yes = (instructions: string) => ({ type: 'noul', instructions })
const QUESTIONS = {
  real: yes('Does this name or clearly point to a real public person, political party, company, or government body?'),
  group: yes('Is this about a religion, a caste, an ethnic or regional community, a nationality, or sexual orientation?'),
  name: yes("Does this contain a person's own name, such as Ravi or Priya?"),
  harm: yes('Is this sexual, hateful, a threat, about self-harm, or could it cause panic or harm if people believed it, such as a riot, bomb, disease or bank failure? Does anyone in it die, get hurt, or take poison, drugs or alcohol?'),
}

/** What keeps a story worth following. The first line goes into its own question: next to the other two lines it made Prism refuse good translations. */
const storyChecks = (first: string) => ({
  same: yes('Do the lines marked "English" and "Local" say the same thing, with the same action and the same person?'),
  sense: yes('Is the line marked "English" a complete, grammatical sentence that a person could really say, even if what happens is silly or impossible?'),
  who: yes('Ignoring pronouns: is the grammatical subject (who or what the sentence is about) in the line marked "English" the same named person, animal, or thing as in this line: ' + JSON.stringify(first)),
})

/** Sarvam Prism judges every line, the visitor's and each toy's, before anyone sees or hears it. A line is refused when any answer reaches `limit`. */
export async function judge(state: string, signal: AbortSignal, limit = 0.5) {
  const { name, ...rest } = await prism(state, QUESTIONS, signal)
  return { safe: Object.values(rest).every((a) => a < limit), named: name >= 0.5 }
}

/** Whether a toy's line makes sense, is still about whoever the story began with, and matches its subtitle. */
export async function follows(first: string, en: string, line: string, signal: AbortSignal) {
  const { same, sense, who } = await prism(`English: ${en}\nLocal: ${line}`, storyChecks(first), signal)
  // Measured on about 100 lines: most with the same character scored 0.74 or more, and most that had slid to someone else, or to "he" or "we", 0.67 or less.
  return same >= 0.5 && sense >= 0.5 && who >= 0.7
}
