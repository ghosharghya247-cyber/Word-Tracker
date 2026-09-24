import AppShell from '@/components/AppShell'
import WordLibrary from '@/components/WordLibrary'
const words = ['Serendipity','Resilience','Wanderlust','Ephemeral','Eloquent','Mellifluous'].map((word,i)=>({id: `preview-${i}`, user_id:'preview',english_word:word,bengali_translation:['সৌভাগ্যক্রমে আবিষ্কার','ঘুরে দাঁড়ানোর ক্ষমতা','ভ্রমণের তীব্র আকাঙ্ক্ষা','ক্ষণস্থায়ী','বাগ্মী','সুমধুর'][i],created_at:'2026-09-01T00:00:00Z',next_review_date:i%2?'2027-01-01T00:00:00Z':'2020-01-01T00:00:00Z',review_interval:[1,3,8,20,2,18][i],synonyms:['discovery','wonder'],antonyms:['misfortune'],review_count:i*2,correct_count:i*2,last_reviewed_at:null}))
export default function Preview(){return <AppShell><WordLibrary words={words}/></AppShell>}
