export interface Word {
  id: string
  user_id: string
  english_word: string
  bengali_translation: string
  created_at: string
  next_review_date: string
  review_interval: number
  synonyms: string[] | null
  antonyms: string[] | null
}
