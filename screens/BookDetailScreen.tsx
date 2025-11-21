
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBooks } from '../context/BooksContext';
import { ArrowLeft, BookOpen, Star, Trash2, FileText, List, Save, Check, Plus, X, Library as LibraryIcon, CheckCircle, Armchair, Briefcase, Bed, HelpCircle } from 'lucide-react';
import axios from 'axios';
import { GOOGLE_BOOKS_API_URL, getHighResImageUrl, translateGenres } from '../constants';

const BookDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { books, updateBook, logReadingActivity, lists, createList, toggleBookInList, libraries, removeBook } = useBooks();
  
  const book = books.find(b => b.id === id);
  
  // Local state for inputs
  const [notes, setNotes] = useState('');
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [editPages, setEditPages] = useState(false);
  
  // List Modal
  const [showListModal, setShowListModal] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Shelf Modal
  const [showShelfModal, setShowShelfModal] = useState(false);

  // Se il libro non esiste (es. cancellato o URL errato), torna alla home
  useEffect(() => {
      if (!book) {
          // Piccola delay per evitare redirect immediati durante caricamenti
          const timer = setTimeout(() => {
               navigate('/', { replace: true });
          }, 100);
          return () => clearTimeout(timer);
      }
  }, [book, navigate]);

  useEffect(() => {
    if (book) {
      setNotes(book.notes || '');
      
      // Se mancano dati cruciali o abbiamo dati vecchi (senza googleId), proviamo ad aggiornare
      const needsUpgrade = !book.googleId || !book.description || !book.pageCount || !book.imageUrl;
      
      if (needsUpgrade && !isLoadingDetails) {
        const timer = setTimeout(() => fetchBookDetails(), 100);
        return () => clearTimeout(timer);
      }
    }
  }, [book?.id]);

  if (!book) {
    return <div className="p-8 text-center text-gray-500 mt-20">Caricamento...</div>;
  }

  const fetchBookDetails = async () => {
    setIsLoadingDetails(true);
    try {
      let url = '';
      
      if (book.googleId) {
          url = `${GOOGLE_BOOKS_API_URL}/${book.googleId}`;
      } else if (book.isbn && book.isbn.length > 0) {
          const searchRes = await axios.get(`${GOOGLE_BOOKS_API_URL}?q=isbn:${book.isbn[0]}&maxResults=1`);
          if (searchRes.data.items && searchRes.data.items.length > 0) {
              const item = searchRes.data.items[0];
              url = `${GOOGLE_BOOKS_API_URL}/${item.id}`;
          }
      }

      if (url) {
          const res = await axios.get(url);
          const info = res.data.volumeInfo;
          const translatedSubjects = translateGenres(info.categories || book.subjects);

          // Usa l'helper per ottenere subito l'URL ad alta risoluzione
          const rawThumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
          const highResImage = getHighResImageUrl(rawThumb, 'google') || book.imageUrl;

          updateBook(book.id, {
              googleId: res.data.id,
              description: info.description?.replace(/<\/?[^>]+(>|$)/g, "") || book.description,
              subjects: translatedSubjects,
              pageCount: info.pageCount || book.pageCount || 300,
              imageUrl: highResImage,
              author_name: info.authors || book.author_name,
              first_publish_year: info.publishedDate ? parseInt(info.publishedDate.substring(0,4)) : book.first_publish_year
          });
      }
    } catch (error) {
      console.error("Errore aggiornamento dettagli Google Books:", error);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleRating = (rating: number) => {
    updateBook(book.id, { rating });
  };

  const handlePageUpdate = (newPage: number) => {
    const total = book.pageCount || 300;
    const safePage = Math.min(Math.max(0, newPage), total);
    const oldPage = book.currentPage || 0;
    const progress = Math.round((safePage / total) * 100);
    
    // Log activity if pages increased
    if (safePage > oldPage) {
        logReadingActivity(book.id, safePage - oldPage);
    }

    const updates: any = { 
      currentPage: safePage,
      progress: progress
    };

    if (safePage > oldPage) {
        updates.lastReadDate = new Date().toISOString();
    }

    // Mark as completed if done
    if (safePage >= total && book.status !== 'completed') {
        updates.status = 'completed';
        updates.finishedDate = new Date().toISOString();
    }
    
    updateBook(book.id, updates);
  };

  const handleSaveNotes = () => {
    updateBook(book.id, { notes });
  };

  const handleCreateList = () => {
      if(newListName.trim()){
          createList(newListName);
          setNewListName('');
      }
  };

  const handleMoveToLibrary = (shelfId?: string) => {
      updateBook(book.id, {
          status: 'library',
          shelfId: shelfId,
          addedDate: new Date().toISOString()
      });
      setShowShelfModal(false);
  };

  const handleDelete = () => {
    if (window.confirm("Sei sicuro di voler eliminare definitivamente questo libro?")) {
      removeBook(book.id);
      // Navigazione esplicita alla Home o Libreria per evitare pagina vuota
      navigate('/', { replace: true });
    }
  };
  
  const getIcon = (name: string) => {
      switch(name) {
          case 'armchair': return <Armchair size={24} className="text-gray-600" />;
          case 'briefcase': return <Briefcase size={24} className="text-gray-600" />;
          case 'bed': return <Bed size={24} className="text-gray-600" />;
          default: return <BookOpen size={24} className="text-gray-600" />;
      }
  }

  const totalPages = book.pageCount || 300;
  const currentPage = book.currentPage || 0;
  const isWishlist = book.status === 'wishlist';
  
  // Translate genres for display
  const displaySubjects = translateGenres(book.subjects);

  // Image Logic
  let bgImage = null;
  let coverImage = null;

  if (book.imageUrl) {
      // Usa helper per High Res
      coverImage = getHighResImageUrl(book.imageUrl, 'google');
      bgImage = coverImage;
  } else if (book.cover_i) {
      coverImage = getHighResImageUrl(undefined, 'openlibrary', book.cover_i);
      bgImage = coverImage;
  }

  return (
    <div className="pb-32 min-h-screen bg-white animate-fade-in">
      {/* Header with Blur Effect */}
      <div className="relative h-64 group">
        <div 
            className="absolute inset-0 bg-cover bg-center blur-xl opacity-50 scale-110 transition-transform duration-700 group-hover:scale-125"
            style={{ backgroundImage: bgImage ? `url(${bgImage})` : undefined }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-white" />
        
        <div className="relative z-10 px-4 pt-4 flex justify-between items-center">
            <button onClick={() => navigate(-1)} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
                <ArrowLeft size={24} />
            </button>
            <div className="flex gap-2">
                <button 
                    onClick={handleDelete} 
                    className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-red-500 hover:text-white transition-colors shadow-sm"
                >
                    <Trash2 size={24} />
                </button>
            </div>
        </div>

        <div className="absolute -bottom-12 left-0 right-0 flex justify-center z-20">
            <div className="w-32 h-48 rounded-lg shadow-2xl overflow-hidden bg-gray-200 border-4 border-white">
                {coverImage ? (
                    <img src={coverImage} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 flex-col">
                        <BookOpen size={32} />
                        <span className="text-xs mt-2">No Cover</span>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="mt-14 px-6 text-center">
          <h1 className="text-2xl font-bold text-text leading-tight mb-1">{book.title}</h1>
          <p className="text-lg text-subtext font-medium">{book.author_name?.join(', ')}</p>
          
          {/* Meta Badges */}
          <div className="flex flex-wrap justify-center gap-2 mt-4 mb-6">
              <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-600 border border-gray-200">
                  {book.first_publish_year || 'Anno N/D'}
              </span>
              {displaySubjects.length > 0 ? (
                  displaySubjects.slice(0, 3).map((sub, idx) => (
                      <span key={idx} className="px-3 py-1 bg-blue-50 rounded-full text-xs font-bold text-primary border border-blue-100">
                          {sub}
                      </span>
                  ))
              ) : (
                  <span className="px-3 py-1 bg-gray-50 text-gray-400 rounded-full text-xs">Nessun tag</span>
              )}
          </div>

          {/* ACTIONS STACK (Side by Side) */}
          <div className="flex gap-3 mb-8">
               {/* List Button */}
               <button 
                    onClick={() => setShowListModal(true)}
                    className="flex-1 py-3.5 rounded-xl font-bold text-base border-2 border-orange-100 bg-orange-50 text-orange-600 shadow-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                >
                    <List size={20} /> Lista
                </button>

               {/* Status/Library Button */}
               <button 
                    onClick={() => isWishlist && setShowShelfModal(true)}
                    disabled={!isWishlist}
                    className={`flex-1 py-3.5 rounded-xl font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-all ${isWishlist ? 'bg-primary text-white active:scale-[0.98]' : 'bg-green-100 text-green-700'}`}
                >
                    {book.status === 'completed' ? <CheckCircle size={20} /> : book.status === 'reading' ? <BookOpen size={20} /> : isWishlist ? <Plus size={20} /> : <LibraryIcon size={20} />}
                    Libreria
                </button>
          </div>

          {/* Reading Progress */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm mb-6 text-left">
              <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                      <BookOpen size={18} className="text-primary" />
                      Stato Lettura
                  </h3>
                  <div className="flex items-center gap-2">
                      {editPages ? (
                          <div className="flex items-center gap-1 animate-fade-in">
                              <input 
                                type="number" 
                                className="w-16 p-1 border rounded text-center text-sm"
                                defaultValue={totalPages}
                                onBlur={(e) => {
                                    const val = parseInt(e.target.value);
                                    if(val > 0) updateBook(book.id, { pageCount: val });
                                    setEditPages(false);
                                }}
                                autoFocus
                              />
                              <span className="text-xs text-gray-500">pagine</span>
                          </div>
                      ) : (
                           <button onClick={() => setEditPages(true)} className="text-xs text-primary font-bold px-2 py-1 bg-primary/5 rounded hover:bg-primary/10 border border-primary/10">
                               Tot: {totalPages} pag.
                           </button>
                      )}
                  </div>
              </div>

              {/* Slider & Inputs */}
              <div className="mb-2">
                  <div className="flex justify-between text-sm font-bold text-gray-500 mb-2">
                      <span>Pagina {currentPage}</span>
                      <span>{book.progress || 0}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max={totalPages} 
                    value={currentPage}
                    onChange={(e) => handlePageUpdate(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
              </div>
              
              {/* Quick Step Buttons */}
              <div className="flex justify-between gap-2 mt-4">
                  <button 
                    onClick={() => handlePageUpdate(Math.max(0, currentPage - 10))}
                    className="flex-1 py-2 rounded-lg bg-gray-50 text-gray-600 text-xs font-bold hover:bg-gray-100 border border-gray-200 active:scale-95 transition-transform"
                  >
                      -10 Pag
                  </button>
                   <button 
                    onClick={() => handlePageUpdate(Math.min(totalPages, currentPage + 10))}
                    className="flex-1 py-2 rounded-lg bg-gray-50 text-gray-600 text-xs font-bold hover:bg-gray-100 border border-gray-200 active:scale-95 transition-transform"
                  >
                      +10 Pag
                  </button>
              </div>
          </div>

          {/* Plot / Trama */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm mb-6 text-left relative overflow-hidden">
             <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-3">
                <FileText size={18} className="text-secondary" />
                Trama
            </h3>
            {isLoadingDetails ? (
                <div className="space-y-2 animate-pulse">
                    <div className="h-3 bg-gray-200 rounded w-full"></div>
                    <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                    <div className="h-3 bg-gray-200 rounded w-4/6"></div>
                </div>
            ) : (
                <>
                    <div className={`text-sm text-gray-600 leading-relaxed transition-all duration-300 ${showFullDesc ? '' : 'line-clamp-4'}`}>
                        {book.description || 'Nessuna trama disponibile. Prova ad aggiornare i dati.'}
                    </div>
                    {book.description && book.description.length > 200 && (
                        <button 
                            onClick={() => setShowFullDesc(!showFullDesc)}
                            className="mt-3 text-primary text-xs font-bold uppercase tracking-wide w-full text-center py-1 hover:bg-primary/5 rounded"
                        >
                            {showFullDesc ? 'Mostra meno' : 'Leggi tutto'}
                        </button>
                    )}
                </>
            )}
          </div>

          {/* Rating & Notes */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm mb-6 text-left">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <Star size={18} className="text-yellow-500" />
                    Valutazione
                </h3>
                <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button 
                            key={star}
                            onClick={() => handleRating(star)}
                            className={`transition-transform active:scale-125 p-1 ${star <= (book.rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`}
                        >
                            <Star size={24} fill={star <= (book.rating || 0) ? "currentColor" : "none"} />
                        </button>
                    ))}
                </div>
              </div>

              <hr className="my-4 border-gray-100" />

              <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-3">
                  <List size={18} className="text-green-500" />
                  Note personali
              </h3>
              <textarea 
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[100px] resize-none"
                placeholder="Scrivi i tuoi pensieri, citazioni o riflessioni..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={handleSaveNotes}
              />
               <div className="flex justify-end mt-2">
                  <button 
                    onClick={handleSaveNotes}
                    className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary transition-colors"
                  >
                      <Save size={12} />
                      {notes === (book.notes || '') ? 'Salvato' : 'Salvataggio...'}
                  </button>
               </div>
          </div>

          {/* Bottom Spacer */}
          <div className="h-8"></div>

          {/* List Modal */}
          {showListModal && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 sm:p-0">
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setShowListModal(false)} />
                  <div className="bg-white rounded-2xl w-full max-w-md p-6 z-50 animate-slide-up shadow-2xl max-h-[80vh] overflow-y-auto">
                      <div className="flex justify-between items-center mb-6">
                          <h3 className="text-xl font-bold text-text">Le tue Liste</h3>
                          <button onClick={() => setShowListModal(false)} className="bg-gray-100 p-2 rounded-full text-gray-500 hover:bg-gray-200">
                              <X size={20} />
                          </button>
                      </div>
                      
                      <div className="space-y-3 mb-6">
                          {lists.map(list => {
                              const isPresent = list.bookIds.includes(book.id);
                              return (
                                  <button
                                      key={list.id}
                                      onClick={() => toggleBookInList(list.id, book.id)}
                                      className={`w-full p-4 rounded-xl border flex items-center justify-between transition-all active:scale-[0.98] ${isPresent ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 border-gray-200 text-text'}`}
                                  >
                                      <span className="font-bold">{list.name}</span>
                                      {isPresent ? <Check size={20} /> : <Plus size={20} className="text-gray-400" />}
                                  </button>
                              )
                          })}
                      </div>

                      <div className="flex gap-2 items-center pt-4 border-t border-gray-100">
                          <input 
                              type="text" 
                              placeholder="Nome nuova lista..."
                              className="flex-1 p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                              value={newListName}
                              onChange={(e) => setNewListName(e.target.value)}
                          />
                          <button 
                              onClick={handleCreateList}
                              disabled={!newListName.trim()}
                              className="p-3 bg-primary text-white rounded-xl disabled:opacity-50"
                          >
                              <Plus size={20} />
                          </button>
                      </div>
                  </div>
              </div>
          )}

          {/* Shelf Selection Modal (Reused logic) */}
          {showShelfModal && (
            <div className="fixed inset-0 z-50 flex items-end justify-center">
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setShowShelfModal(false)} />
                <div className="bg-white rounded-t-3xl w-full max-w-md p-6 z-50 animate-slide-up max-h-[85vh] overflow-y-auto shadow-2xl">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold text-text">Scegli la Libreria</h3>
                        <button onClick={() => setShowShelfModal(false)} className="bg-gray-100 p-2 rounded-full text-gray-500 hover:bg-gray-200">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                        {libraries.map(lib => (
                            <button
                                key={lib.id}
                                onClick={() => handleMoveToLibrary(lib.id)}
                                className="flex flex-col items-center justify-center p-4 bg-gray-50 border border-gray-100 rounded-xl active:bg-gray-100 active:scale-[0.98] transition-all hover:border-primary/30 h-28"
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${lib.color || 'bg-blue-500'} text-white shadow-sm`}>
                                    {getIcon(lib.icon)}
                                </div>
                                <span className="font-bold text-text text-sm text-center line-clamp-1 w-full">{lib.name}</span>
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={() => handleMoveToLibrary(undefined)}
                        className="w-full flex items-center justify-center p-3 bg-white border border-dashed border-gray-300 rounded-xl text-gray-500 font-medium text-sm active:bg-gray-50 gap-2"
                    >
                        <HelpCircle size={16} />
                        <span>Decidi dopo / Non catalogati</span>
                    </button>
                </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default BookDetailScreen;
