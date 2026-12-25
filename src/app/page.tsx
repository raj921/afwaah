import { Afwaah } from '@/components/afwaah'
import { type Row, scores } from '@/lib/scores'
import results from '../../stress/results.json'

export default function Page() {
  return <Afwaah scores={scores(results as Row[])} />
}
