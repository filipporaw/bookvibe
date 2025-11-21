import { Library, UserStats } from "./types";

export const DEFAULT_LIBRARIES: Library[] = [
  { id: 'lib-1', name: 'Soggiorno', icon: 'armchair', color: 'bg-blue-500' },
  { id: 'lib-2', name: 'Camera da letto', icon: 'bed', color: 'bg-purple-500' },
  { id: 'lib-3', name: 'Ufficio', icon: 'briefcase', color: 'bg-orange-500' },
];

export const MOCK_STATS: UserStats = {
  booksReadThisYear: 12,
  totalPages: 3420,
  streakDays: 5,
  monthlyReads: [
    { month: 'Gen', count: 2 },
    { month: 'Feb', count: 3 },
    { month: 'Mar', count: 1 },
    { month: 'Apr', count: 4 },
    { month: 'Mag', count: 2 },
    { month: 'Giu', count: 0 },
  ],
  topGenres: [
    { name: 'Sci-Fi', value: 40 },
    { name: 'Thriller', value: 30 },
    { name: 'Romanzo', value: 20 },
    { name: 'Saggistica', value: 10 },
  ],
};

export const GOOGLE_BOOKS_API_URL = 'https://www.googleapis.com/books/v1/volumes';

export const GENRE_TRANSLATIONS: Record<string, string> = {
  'Fiction': 'Narrativa',
  'Science Fiction': 'Fantascienza',
  'Fantasy': 'Fantasy',
  'Thriller': 'Thriller',
  'Mystery': 'Giallo',
  'Romance': 'Rosa',
  'History': 'Storia',
  'Biography': 'Biografia',
  'Business': 'Business',
  'Self-Help': 'Crescita Personale',
  'Computers': 'Informatica',
  'Cooking': 'Cucina',
  'Travel': 'Viaggi',
  'Art': 'Arte',
  'Design': 'Design',
  'Architecture': 'Architettura',
  'Psychology': 'Psicologia',
  'Philosophy': 'Filosofia',
  'Religion': 'Religione',
  'Science': 'Scienza',
  'Mathematics': 'Matematica',
  'Education': 'Educazione',
  'Comics': 'Fumetti',
  'Graphic Novels': 'Graphic Novel',
  'Young Adult': 'Young Adult',
  'Children': 'Bambini',
  'Poetry': 'Poesia',
  'Drama': 'Teatro',
  'Horror': 'Horror',
  'Adventure': 'Avventura'
};

export const translateGenres = (genres?: string[]): string[] => {
  if (!genres) return [];
  return genres.map(g => GENRE_TRANSLATIONS[g] || g);
};

export const getHighResImageUrl = (url?: string, source: 'google' | 'openlibrary' = 'google', coverId?: number): string | undefined => {
  if (source === 'google' && url) {
      // Fix Google Books Image URL to get highest quality
      let newUrl = url.replace('http:', 'https:');
      
      // Remove curl effect
      newUrl = newUrl.replace('&edge=curl', '');
      
      // Force high res: replace zoom parameter with zoom=0 (largest available)
      if (newUrl.includes('&zoom=')) {
         newUrl = newUrl.replace(/&zoom=\d/, '&zoom=0');
      } else {
         newUrl += '&zoom=0';
      }
      
      return newUrl;
  }
  
  if (source === 'openlibrary' && coverId) {
      // L = Large (approx 600px height)
      return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`;
  }
  
  return url;
};