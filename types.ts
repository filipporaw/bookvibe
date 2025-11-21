export interface Book {
  id: string;
  googleId?: string; // ID univoco Google Books
  title: string;
  author_name?: string[];
  cover_i?: number; // Legacy Open Library
  imageUrl?: string; // URL diretto (Google Books)
  isbn?: string[];
  first_publish_year?: number;
  status: 'reading' | 'completed' | 'wishlist' | 'library';
  rating?: number; // 1-5
  progress?: number; // 0-100
  addedDate: string;
  finishedDate?: string; // Data completamento
  lastReadDate?: string; // Data ultima lettura
  notes?: string;
  shelfId?: string;
  
  // Dettagli
  description?: string;
  subjects?: string[]; // Generi / Categorie
  pageCount?: number;
  currentPage?: number;
  totalChapters?: number;
}

export interface Library {
  id: string;
  name: string;
  icon: string;
  description?: string;
  color?: string;
}

export interface UserProfile {
  name: string;
  avatar?: string; // Base64 o URL
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string; // ISO String
  pagesRead: number;
}

export type TimeFilter = 'all' | 'year' | 'month' | 'week';

export interface CalculatedStats {
  booksRead: number;
  pagesRead: number;
  readingDays: number;
  streak: number;
  avgPagesPerDay?: number;
}

export interface UserStats {
  // Legacy props for backward compatibility if needed, 
  // but we will use CalculatedStats mostly
  booksReadThisYear: number;
  totalPages: number;
  streakDays: number;
  monthlyReads: { month: string; count: number }[];
  topGenres: { name: string; value: number }[];
}

export interface BookList {
  id: string;
  name: string;
  type: 'custom' | 'shared';
  bookIds: string[];
  sharedBy?: string;
  importDate?: string;
}