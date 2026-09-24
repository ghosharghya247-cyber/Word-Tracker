import AppShell from '@/components/AppShell'
import FlashcardDeck from '@/components/FlashcardDeck'
import StudyHeading from '@/components/StudyHeading'
export default function Preview(){return <AppShell><main className="mx-auto max-w-2xl px-6 py-12"><StudyHeading mode="cards"/><FlashcardDeck words={[{id:'preview',user_id:'preview',english_word:'Serendipity',bengali_translation:'সৌভাগ্যক্রমে আবিষ্কার',created_at:'2026-09-01',next_review_date:'2026-09-01',review_interval:1,synonyms:[],antonyms:[],review_count:0,correct_count:0,last_reviewed_at:null}]} /></main></AppShell>}
