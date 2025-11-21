
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Book, Library, BookList, UserProfile, ReadingSession, TimeFilter, CalculatedStats } from '../types';
import { DEFAULT_LIBRARIES } from '../constants';

interface BooksContextType {
  books: Book[];
  libraries: Library[];
  lists: BookList[];
  userProfile: UserProfile;
  readingSessions: ReadingSession[];
  
  addBook: (book: Book) => void;
  updateBook: (id: string, updates: Partial<Book>) => void;
  removeBook: (id: string) => void;
  addLibrary: (lib: Library) => void;
  reorderLibraries: (newLibraries: Library[]) => void;
  
  // Gestione Liste
  createList: (name: string) => void;
  toggleBookInList: (listId: string, bookId: string) => void;
  
  // Gestione Profilo e Stats
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  logReadingActivity: (bookId: string, pagesDelta: number) => void;
  getStats: (filter: TimeFilter) => CalculatedStats;
  
  getBooksByShelf: (shelfId: string) => Book[];
  getBooksByStatus: (status: Book['status']) => Book[];
}

const BooksContext = createContext<BooksContextType | undefined>(undefined);

const DEFAULT_PROFILE: UserProfile = {
  name: 'Mario App',
  avatar: undefined
};

export const BooksProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- State Initialization ---
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem('bookvibe_books');
    return saved ? JSON.parse(saved) : [];
  });

  const [libraries, setLibraries] = useState<Library[]>(() => {
    const saved = localStorage.getItem('bookvibe_libraries');
    return saved ? JSON.parse(saved) : DEFAULT_LIBRARIES;
  });

  const [lists, setLists] = useState<BookList[]>(() => {
    const saved = localStorage.getItem('bookvibe_lists');
    if (saved) return JSON.parse(saved);
    // Default Wishlist if empty
    return [{ id: 'wishlist', name: 'Wishlist', type: 'custom', bookIds: [] }];
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('bookvibe_profile');
    return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
  });

  const [readingSessions, setReadingSessions] = useState<ReadingSession[]>(() => {
    const saved = localStorage.getItem('bookvibe_sessions');
    return saved ? JSON.parse(saved) : [];
  });

  // --- Persistence ---
  useEffect(() => { localStorage.setItem('bookvibe_books', JSON.stringify(books)); }, [books]);
  useEffect(() => { localStorage.setItem('bookvibe_libraries', JSON.stringify(libraries)); }, [libraries]);
  useEffect(() => { localStorage.setItem('bookvibe_lists', JSON.stringify(lists)); }, [lists]);
  useEffect(() => { localStorage.setItem('bookvibe_profile', JSON.stringify(userProfile)); }, [userProfile]);
  useEffect(() => { localStorage.setItem('bookvibe_sessions', JSON.stringify(readingSessions)); }, [readingSessions]);

  // --- Book Actions ---
  const addBook = (book: Book) => {
    setBooks(prev => {
      if (prev.some(b => b.id === book.id)) return prev;
      return [book, ...prev];
    });
  };

  const updateBook = (id: string, updates: Partial<Book>) => {
    setBooks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const removeBook = (id: string) => {
    setBooks(prev => prev.filter(b => b.id !== id));
  };

  const addLibrary = (lib: Library) => {
    setLibraries(prev => [...prev, lib]);
  };

  const reorderLibraries = (newLibraries: Library[]) => {
    setLibraries(newLibraries);
  };

  // --- List Actions ---
  const createList = (name: string) => {
    const newList: BookList = {
        id: `list-${Date.now()}`,
        name,
        type: 'custom',
        bookIds: []
    };
    setLists(prev => [...prev, newList]);
  };

  const toggleBookInList = (listId: string, bookId: string) => {
    setLists(prev => prev.map(l => {
        if (l.id === listId) {
            const exists = l.bookIds.includes(bookId);
            return {
                ...l,
                bookIds: exists ? l.bookIds.filter(id => id !== bookId) : [...l.bookIds, bookId]
            };
        }
        return l;
    }));
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setUserProfile(prev => ({ ...prev, ...updates }));
  };

  // --- Logging & Stats ---

  const logReadingActivity = (bookId: string, pagesDelta: number) => {
    if (pagesDelta <= 0) return; // Non loggare decrementi o zero

    const newSession: ReadingSession = {
      id: Date.now().toString(),
      bookId,
      date: new Date().toISOString(),
      pagesRead: pagesDelta
    };
    setReadingSessions(prev => [...prev, newSession]);
  };

  const getStats = (filter: TimeFilter): CalculatedStats => {
    const now = new Date();
    let startDate: Date | null = null;

    // Determina la data di inizio in base al filtro
    switch (filter) {
      case 'week':
        const day = now.getDay() || 7; // Make Sunday 7
        if (day !== 1) now.setHours(-24 * (day - 1));
        startDate = new Date(now.setHours(0, 0, 0, 0)); // Start of week (Monday approx)
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'all':
      default:
        startDate = null;
    }

    // Helper: check if date is in range
    const isInRange = (dateStr?: string) => {
      // Se il filtro è 'all' (startDate null), includiamo tutto, anche se non ha data (es. importati come 'già letti')
      if (!startDate) return true;
      
      // Se c'è un filtro temporale specifico, la data deve esistere ed essere nel range
      if (!dateStr) return false;
      return new Date(dateStr) >= startDate;
    };

    // 1. Libri Letti (Completed)
    const booksRead = books.filter(b => b.status === 'completed' && isInRange(b.finishedDate)).length;

    // 2. Pagine Lette (Somma sessioni nel periodo)
    const relevantSessions = readingSessions.filter(s => isInRange(s.date));
    const pagesRead = relevantSessions.reduce((acc, curr) => acc + curr.pagesRead, 0);

    // 3. Giorni di Lettura (Giorni unici nelle sessioni)
    const uniqueDays = new Set(relevantSessions.map(s => s.date.split('T')[0]));
    const readingDays = uniqueDays.size;

    // 4. Streak (Giorni consecutivi all'indietro partendo da oggi/ieri)
    let streak = 0;
    if (readingSessions.length > 0) {
        const sortedDates = [...new Set(readingSessions.map(s => s.date.split('T')[0]))].sort().reverse();
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        
        if (sortedDates.includes(today)) {
            streak = 1;
            let currentCheck = new Date();
            
            // Check back in time
            for (let i = 1; i < sortedDates.length; i++) {
                 currentCheck.setDate(currentCheck.getDate() - 1);
                 const checkStr = currentCheck.toISOString().split('T')[0];
                 if (sortedDates.includes(checkStr)) {
                     streak++;
                 } else {
                     break;
                 }
            }
        } else if (sortedDates.includes(yesterday)) {
            streak = 1; 
            // Logic simplified: if read yesterday, streak is at least 1.
            // For full logic, we'd need to loop backwards from yesterday too.
            let currentCheck = new Date();
            currentCheck.setDate(currentCheck.getDate() - 1); // Start from yesterday
             for (let i = 1; i < sortedDates.length; i++) {
                 currentCheck.setDate(currentCheck.getDate() - 1);
                 const checkStr = currentCheck.toISOString().split('T')[0];
                 if (sortedDates.includes(checkStr)) {
                     streak++;
                 } else {
                     break;
                 }
            }
        }
    }

    // Avg Pages per day (in the selected period)
    const daysElapsed = startDate ? Math.max(1, Math.ceil((new Date().getTime() - startDate.getTime()) / (1000 * 3600 * 24))) : readingDays || 1;
    const avgPagesPerDay = Math.round(pagesRead / (filter === 'all' ? (readingDays || 1) : daysElapsed));

    return {
      booksRead,
      pagesRead,
      readingDays,
      streak,
      avgPagesPerDay
    };
  };

  // --- Getters ---
  const getBooksByShelf = (shelfId: string) => books.filter(b => b.shelfId === shelfId);
  const getBooksByStatus = (status: Book['status']) => books.filter(b => b.status === status);

  return (
    <BooksContext.Provider value={{ 
      books, 
      libraries, 
      lists,
      userProfile,
      readingSessions,
      addBook, 
      updateBook, 
      removeBook, 
      addLibrary,
      reorderLibraries,
      createList,
      toggleBookInList,
      updateUserProfile,
      logReadingActivity,
      getStats,
      getBooksByShelf,
      getBooksByStatus
    }}>
      {children}
    </BooksContext.Provider>
  );
};

export const useBooks = () => {
  const context = useContext(BooksContext);
  if (!context) throw new Error("useBooks must be used within a BooksProvider");
  return context;
};
