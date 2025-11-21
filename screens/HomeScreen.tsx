
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooks } from '../context/BooksContext';
import { Bell, Plus, X, ScanLine, ChevronRight, BookOpen, MoreVertical } from 'lucide-react';
import BookCard from '../components/BookCard';
import { TimeFilter } from '../types';

const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { getBooksByStatus, books, updateBook, getStats } = useBooks();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Stats Filter State
  const [statsFilter, setStatsFilter] = useState<TimeFilter>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Sort reading books by last read date (most recent first)
  const readingBooks = getBooksByStatus('reading').sort((a, b) => {
    const dateA = new Date(a.lastReadDate || a.addedDate).getTime();
    const dateB = new Date(b.lastReadDate || b.addedDate).getTime();
    return dateB - dateA;
  });

  // Get recently opened/interacted (Sorted by lastReadDate OR addedDate)
  const recentBooks = [...books].sort((a, b) => {
      const dateA = new Date(a.lastReadDate || a.addedDate).getTime();
      const dateB = new Date(b.lastReadDate || b.addedDate).getTime();
      return dateB - dateA;
  }).slice(0, 5);

  const availableBooks = books.filter(b => b.status !== 'reading');

  // Get Real Stats
  const stats = getStats(statsFilter);

  const handleStartReading = (bookId: string) => {
    updateBook(bookId, { status: 'reading', progress: 0, currentPage: 0 });
    setIsModalOpen(false);
    navigate(`/book/${bookId}`);
  };

  const filterLabels: Record<TimeFilter, string> = {
    all: 'Sempre',
    year: 'Anno Corrente',
    month: 'Mese Corrente',
    week: 'Settimana'
  };

  return (
    <div className="pb-24 animate-fade-in relative min-h-screen" onClick={() => setShowFilterMenu(false)}>
      {/* Header */}
      <header className="px-4 pt-8 pb-4 flex justify-between items-center bg-white sticky top-0 z-10 border-b border-gray-100/50 backdrop-blur-md bg-white/80">
        <div className="flex items-center">
            {/* LOGO PLACEHOLDER: Sostituisci src con il percorso del tuo logo caricato */}
            <img 
              src="https://placehold.co/300x80/transparent/007AFF?text=BOOK+VIBE&font=montserrat" 
              alt="BookVibe" 
              className="h-10 object-contain" 
            />
        </div>
        <button className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors relative">
            <Bell size={20} className="text-text" />
            <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
        </button>
      </header>

      <div className="px-4 mt-6">
        {/* Stats Row with Filter */}
        <div className="flex justify-between items-center mb-2 px-1">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Statistiche: {filterLabels[statsFilter]}</h2>
            <div className="relative">
                <button 
                    onClick={(e) => { e.stopPropagation(); setShowFilterMenu(!showFilterMenu); }}
                    className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
                >
                    <MoreVertical size={20} />
                </button>
                {showFilterMenu && (
                    <div className="absolute right-0 top-8 bg-white rounded-xl shadow-xl border border-gray-100 w-40 z-20 overflow-hidden animate-fade-in">
                        {(Object.keys(filterLabels) as TimeFilter[]).map((key) => (
                            <button
                                key={key}
                                onClick={() => setStatsFilter(key)}
                                className={`w-full text-left px-4 py-3 text-sm font-medium hover:bg-gray-50 ${statsFilter === key ? 'text-primary bg-primary/5' : 'text-text'}`}
                            >
                                {filterLabels[key]}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center transition-all hover:shadow-md">
                <span className="text-2xl font-bold text-primary">{stats.booksRead}</span>
                <span className="text-[10px] text-subtext font-medium uppercase tracking-wider mt-1">Libri Letti</span>
            </div>
             <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center transition-all hover:shadow-md">
                <span className="text-2xl font-bold text-secondary">{stats.pagesRead}</span>
                <span className="text-[10px] text-subtext font-medium uppercase tracking-wider mt-1">Pagine</span>
            </div>
             <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center transition-all hover:shadow-md">
                <span className="text-2xl font-bold text-orange-500">{stats.readingDays}</span>
                <span className="text-[10px] text-subtext font-medium uppercase tracking-wider mt-1">Giorni</span>
            </div>
        </div>

        {/* Currently Reading */}
        <section className="mb-8">
            <div className="flex justify-between items-end mb-4">
                <h2 className="text-xl font-bold text-text">In Lettura</h2>
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="text-primary text-sm font-medium flex items-center gap-1 hover:bg-primary/5 px-2 py-1 rounded-lg transition-colors"
                >
                    <Plus size={16} /> Nuova Lettura
                </button>
            </div>
            
            {readingBooks.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                    {readingBooks.map(book => (
                        <BookCard key={book.id} book={book} variant="vertical" fluid />
                    ))}
                </div>
            ) : (
                <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-gray-300">
                    <p className="text-subtext text-sm">Non stai leggendo nulla al momento.</p>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="mt-3 text-primary font-semibold text-sm px-4 py-2 bg-primary/10 rounded-full hover:bg-primary/20 transition-colors"
                    >
                        Inizia un libro
                    </button>
                </div>
            )}
        </section>

        {/* Recently Added/Opened */}
        <section>
            <div className="flex justify-between items-end mb-4">
                <h2 className="text-xl font-bold text-text">Ultimi Aperti</h2>
            </div>
            <div className="flex overflow-x-auto no-scrollbar pb-4 -mx-4 px-4">
                {recentBooks.length > 0 ? (
                    recentBooks.map(book => (
                        <BookCard key={book.id} book={book} variant="vertical" />
                    ))
                ) : (
                     <div className="w-full text-center py-8 text-gray-400 text-sm">
                        La tua libreria è vuota.
                    </div>
                )}
            </div>
        </section>
      </div>

      {/* Start Book Modal */}
      {isModalOpen && (
        <>
            <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 transition-opacity" onClick={() => setIsModalOpen(false)} />
            <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.15)] max-w-md mx-auto animate-slide-up max-h-[85vh] flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-text">Inizia Nuova Lettura</h3>
                    <button onClick={() => setIsModalOpen(false)} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Action 1: Scan */}
                <button 
                    onClick={() => navigate('/search', { state: { autoScan: true, startReading: true } })}
                    className="w-full p-4 bg-gradient-to-r from-primary to-blue-600 rounded-2xl text-white shadow-lg shadow-blue-200/50 flex items-center justify-between mb-8 active:scale-[0.98] transition-transform group"
                >
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-md shadow-inner">
                            <ScanLine size={24} />
                        </div>
                        <div className="text-left">
                            <p className="font-bold text-lg">Scannerizza ISBN</p>
                            <p className="text-blue-100 text-xs">Aggiungi e inizia subito</p>
                        </div>
                    </div>
                    <ChevronRight size={24} className="text-white/70 group-hover:translate-x-1 transition-transform" />
                </button>

                {/* Action 2: Pick from Library */}
                <div className="flex-1 overflow-y-auto -mx-2 px-2">
                    <h4 className="text-xs font-bold text-subtext uppercase tracking-wider mb-4 sticky top-0 bg-white py-2">Dalla tua Libreria</h4>
                    {availableBooks.length > 0 ? (
                        <div className="space-y-3 pb-4">
                            {availableBooks.map(book => (
                                <div 
                                    key={book.id}
                                    onClick={() => handleStartReading(book.id)}
                                    className="flex items-center p-3 bg-gray-50 rounded-xl border border-gray-100 active:bg-gray-100 transition-colors cursor-pointer"
                                >
                                    {book.cover_i ? (
                                        <img src={`https://covers.openlibrary.org/b/id/${book.cover_i}-S.jpg`} className="w-10 h-14 object-cover rounded shadow-sm bg-gray-200" alt="" />
                                    ) : (
                                        <div className="w-10 h-14 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-400 shadow-inner">No img</div>
                                    )}
                                    <div className="ml-3 flex-1">
                                        <h5 className="font-bold text-text text-sm line-clamp-1">{book.title}</h5>
                                        <p className="text-xs text-subtext line-clamp-1">{book.author_name?.join(', ')}</p>
                                    </div>
                                    <div className="px-3 py-1.5 bg-white rounded-lg text-xs font-bold text-primary border border-gray-100 shadow-sm">
                                        Inizia
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-200 mb-4">
                            <BookOpen size={32} className="mx-auto mb-2 opacity-30" />
                            <p className="text-sm">Nessun libro disponibile.</p>
                        </div>
                    )}
                </div>
            </div>
        </>
       )}
    </div>
  );
};

export default HomeScreen;
