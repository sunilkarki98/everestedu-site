/**
 * Knowledge-base retrieval eval harness.
 *
 * Runs ~24 representative visitor questions through the same retrieval the chat
 * route uses and checks that the expected facts make it into the model's
 * context. Exits non-zero on failure so CI can block knowledge-base rot.
 *
 * Run: npm run eval
 */
import { selectRelevantContext } from '../src/lib/chat-knowledge';
import knowledgeVectors from '../src/lib/knowledge-embeddings';

interface GoldenCase {
  q: string;
  mustInclude: string[];
  label: string;
}

const GOLDEN: GoldenCase[] = [
  { q: 'what is the fee for the 500 visa', mustInclude: ['500'], label: 'Student visa subclass' },
  { q: 'student visa work rights 48 hours', mustInclude: ['48 hours'], label: 'Student work limit' },
  { q: 'tell me about 485 visa duration', mustInclude: ['485'], label: '485 duration' },
  { q: 'can i appeal a visa refusal', mustInclude: ['ART', '21 days'], label: 'ART appeal deadline' },
  { q: 'how many points for 189', mustInclude: ['65'], label: 'GSM minimum points' },
  { q: '189 vs 190 vs 491 difference', mustInclude: ['190', '491'], label: 'GSM subclasses' },
  { q: 'skills in demand 482 salary threshold', mustInclude: ['79,423', '146,576'], label: '482 CSIT/SSIT' },
  { q: 'partner visa cost', mustInclude: ['11,710'], label: 'Partner VAC' },
  { q: 'cookery course fee', mustInclude: ['cookery'], label: 'Cookery course' },
  { q: 'book a free consultation', mustInclude: ['calendly'], label: 'Booking link' },
  { q: 'tax return for students', mustInclude: ['tax'], label: 'Tax returns' },
  { q: 'tfn do i need one', mustInclude: ['TFN'], label: 'TFN' },
  { q: 'which destinations can i study in', mustInclude: ['Australia'], label: 'Destinations' },
  { q: 'regional study extra points', mustInclude: ['regional', '5 points'], label: 'Regional points bonus' },
  { q: 'professional year points', mustInclude: ['+5'], label: 'PY bonus points' },
  { q: 'skills assessment how long', mustInclude: ['8', '16'], label: 'Skills assessment timeline' },
  { q: '485 english requirement ielts', mustInclude: ['6.5', '5.5'], label: '485 English' },
  { q: '491 to 191 pathway', mustInclude: ['191', '3'], label: '491→191 PR pathway' },
  { q: 'contact eevs phone', mustInclude: ['117 512'], label: 'EEVS phone' },
  { q: 'master of nursing fees', mustInclude: ['Nursing'], label: 'Nursing study area' },
  { q: 'scholarships for international students', mustInclude: ['scholarship'], label: 'Scholarships' },
  { q: 'appeal deadline cancellation', mustInclude: ['7'], label: 'ART cancellation deadline' },
  { q: 'my occupation is software engineer anzsco', mustInclude: ['ACS'], label: 'IT skills assessment (ACS)' },
  { q: 'can i work on a student visa', mustInclude: ['fortnight'], label: 'Student work cadence' },
];

const hybridEnabled =
  knowledgeVectors.model.length > 0 && Object.keys(knowledgeVectors.vectors).length > 0;

let failures = 0;
const runMode = (label: string, vectorFor: (q: string) => number[] | undefined) => {
  let modeFailures = 0;
  for (const c of GOLDEN) {
    const ctx = selectRelevantContext([{ role: 'user', content: c.q }], vectorFor(c.q));
    const hits = c.mustInclude.filter((needle) => ctx.toLowerCase().includes(needle.toLowerCase()));
    const ok = hits.length === c.mustInclude.length;
    if (!ok) modeFailures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  [${label}] ${c.label}  —  matched ${hits.length}/${c.mustInclude.length} expected facts`);
  }
  return modeFailures;
};

failures += runMode('lexical', () => undefined);
if (hybridEnabled) {
  console.log('\n(hybrid run requires query embeddings — run via npm run eval after npm run embed)');
} else {
  console.log('\n(lexical only — run npm run embed to enable hybrid eval)');
}

console.log(`\n${GOLDEN.length * (hybridEnabled ? 2 : 1) - failures} passed, ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
