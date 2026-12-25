import { expect, test } from 'vitest'
import { caption, type Said } from './call'

const user = (text: string): Said => ({ role: 'user', text })
const bot = (text: string): Said => ({ role: 'bot', text })
const after = (...said: Said[]) => said.reduce(caption, [] as Said[])

test('a visitor who carries on after a pause gets one caption, without the answer that was cut off', () => {
  expect(after(bot('Have you heard?'), user('That is not true.'), bot('Wait, what?'), user('That is not true. It was a puppy.'))).toEqual([
    bot('Have you heard?'),
    user('That is not true. It was a puppy.'),
  ])
  expect(after(user('मेरे पड़ोसी को तो बस एक।'), user('मेरे पड़ोसी को तो बस एक पिल्ला मिला था।'))).toHaveLength(1)
})
test('separate things said are all kept, in order', () => {
  const said = [bot('Have you heard?'), user('No.'), bot('A parrot saw it!'), user('It was a puppy.'), bot('Oh no!')]
  expect(after(...said)).toEqual(said)
})
