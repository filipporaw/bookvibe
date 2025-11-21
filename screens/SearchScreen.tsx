import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, ScanLine, X, Plus, Check, AlertCircle, BookOpen, Armchair, Briefcase, Bed, HelpCircle, CheckCircle, Info, Calendar, Layers, ArrowLeft, List, Share2 } from 'lucide-react';
import { GOOGLE_BOOKS_API_URL, translateGenres, getHighResImageUrl } from '../constants';
import { Book } from '../types';
import { useBooks } from '../context/BooksContext';

// Add support for the experimental Barcode Detection API
declare global {
  class BarcodeDetector {
    constructor(options?: { formats: string[] });
    detect(image: ImageBitmapSource): Promise<Array<{ rawValue: string; format: string }>>;
    static getSupportedFormats(): Promise<string[]>;
  }
  interface Window {
    BarcodeDetector: typeof BarcodeDetector;
  }
}

const SearchScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { autoScan, startReading } = (location.state as { autoScan?: boolean; startReading?: boolean }) || {};

  const [mode, setMode] = useState<'manual' | 'scanner'>(autoScan ? 'scanner' : 'manual');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [scannerSupported, setScannerSupported] = useState(true);
  
  // Shelf Selection State
  const [pendingBookItem, setPendingBookItem] = useState<any | null>(null);
  const [showShelfModal, setShowShelfModal] = useState(false);
  const [isHistoryMode, setIsHistoryMode] = useState(false); // New state for "Already Read" toggle
  
  // Preview State
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  // List Logic in Search
  const [showListModal, setShowListModal] = useState(false);
  const [listBookId, setListBookId] = useState<string | null>(null);
  const [newListName, setNewListName] = useState('');

  const { addBook, updateBook, books, libraries, lists, createList, toggleBookInList } = useBooks();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const scanReqRef = useRef<number | null>(null);

  // Search Handler (Google Books)
  const handleSearch = async (overrideQuery?: string) => {
    let term = overrideQuery || query;
    if (!term.trim()) return;
    
    // Se è una scansione (solo numeri), cerchiamo per ISBN
    const isIsbn = /^\d+$/.test(term);
    const searchParam = isIsbn ? `isbn:${term}` : term;

    if (overrideQuery) {
      setQuery(overrideQuery);
      setMode('manual');
    }

    setLoading(true);
    try {
      // Google Books API call
      const response = await axios.get(`${GOOGLE_BOOKS_API_URL}?q=${encodeURIComponent(searchParam)}&maxResults=15`);
      setResults(response.data.items || []);
    } catch (error) {
      console.error("Search failed", error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // --- BOOK CREATION HELPER ---
  const createBookObject = (item: any, status: Book['status'] = 'library', shelfId?: string, historyMode = false): Book => {
    const info = item.volumeInfo;
    const translatedSubjects = translateGenres(info.categories);
    const rawImage = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
    
    let progress = (status === 'reading') ? 0 : undefined;
    let finishedDate = undefined;
    let currentPage = 0;

    if (historyMode) {
        status = 'completed';
        progress = 100;
        currentPage = info.pageCount || 300;
    }

    return {
      id: item.id,
      googleId: item.id,
      title: info.title,
      author_name: info.authors || ['Sconosciuto'],
      imageUrl: getHighResImageUrl(rawImage, 'google'), // Store better URL if possible
      first_publish_year: info.publishedDate ? parseInt(info.publishedDate.substring(0,4)) : undefined,
      status: status,
      progress: progress,
      addedDate: new Date().toISOString(),
      finishedDate: finishedDate,
      isbn: info.industryIdentifiers?.map((i: any) => i.identifier),
      shelfId: shelfId,
      description: info.description,
      subjects: translatedSubjects,
      pageCount: info.pageCount,
      currentPage: currentPage
    };
  };

  // Triggered when user clicks "Add"
  const onAddClick = (item: any) => {
    setPendingBookItem(item);
    setPreviewItem(null); // Close preview if open
    setIsHistoryMode(false); // Reset toggle
    setShowShelfModal(true);
  };

  // Triggered when user clicks "Info" (Now card click)
  const onPreviewClick = (item: any) => {
      setPreviewItem(item);
  };

  // Triggered when user clicks "Liste"
  const onListClick = (item: any) => {
    // If book not in DB, add it first (as wishlist item)
    if (!isBookInDb(item.id)) {
        const newBook = createBookObject(item, 'wishlist');
        addBook(newBook);
    }
    setListBookId(item.id);
    setShowListModal(true);
  };

  // Finalize adding the book
  const confirmAddBook = (shelfId?: string) => {
    if (!pendingBookItem) return;
    
    const existingBook = books.find(b => b.id === pendingBookItem.id);
    
    // Se il libro esiste già (es. wishlist), lo aggiorniamo
    if (existingBook) {
        const updates: Partial<Book> = {
            status: isHistoryMode ? 'completed' : (startReading ? 'reading' : 'library'),
            shelfId: shelfId
        };
        
        if (isHistoryMode) {
            updates.progress = 100;
            updates.currentPage = existingBook.pageCount || 300;
        } else if (startReading) {
            updates.progress = 0;
            updates.currentPage = 0;
        }
        
        updateBook(existingBook.id, updates);
        
        if (startReading && !isHistoryMode) {
            navigate(`/book/${existingBook.id}`);
        }
    } else {
        // Create New
        let status: Book['status'] = startReading ? 'reading' : 'library';
        const newBook = createBookObject(pendingBookItem, status, shelfId, isHistoryMode);
        addBook(newBook);
        
        if (startReading && !isHistoryMode) {
            navigate(`/book/${newBook.id}`);
        }
    }

    setPendingBookItem(null);
    setShowShelfModal(false);
  };

  // Checks if book exists in DB at all (library or wishlist)
  const isBookInDb = (googleId: string) => {
      return books.some(b => b.id === googleId || b.googleId === googleId);
  }

  // Checks if book is officially in the library (owned/reading/completed)
  const isBookInLibrary = (googleId: string) => {
      const book = books.find(b => b.id === googleId || b.googleId === googleId);
      return book && book.status !== 'wishlist';
  }

  const handleCreateList = () => {
    if(newListName.trim()){
        createList(newListName);
        setNewListName('');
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

  // Camera Logic
  useEffect(() => {
      if (mode === 'scanner') {
          startCamera();
      } else {
          stopCamera();
      }
      return () => stopCamera();
  }, [mode]);

  const startCamera = async () => {
      try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'environment',
                width: { ideal: 1280 },
                height: { ideal: 720 }
            } 
          });
          setStream(mediaStream);
          
          if (videoRef.current) {
              videoRef.current.srcObject = mediaStream;
              videoRef.current.onloadedmetadata = () => {
                videoRef.current?.play();
                detectBarcode();
              };
          }
      } catch (err) {
          console.error("Camera access denied", err);
          setMode('manual');
      }
  };

  const stopCamera = () => {
      if (scanReqRef.current) {
        cancelAnimationFrame(scanReqRef.current);
        scanReqRef.current = null;
      }
      if (stream) {
          stream.getTracks().forEach(track => track.stop());
          setStream(null);
      }
  };

  const detectBarcode = async () => {
    if (!('BarcodeDetector' in window)) {
      setScannerSupported(false);
      return;
    }

    try {
      const barcodeDetector = new window.BarcodeDetector({ formats: ['ean_13', 'isbn'] });
      
      const renderLoop = async () => {
        if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
           try {
             const barcodes = await barcodeDetector.detect(videoRef.current);
             if (barcodes.length > 0) {
               const isbn = barcodes[0].rawValue;
               if (scanReqRef.current) cancelAnimationFrame(scanReqRef.current);
               handleSearch(isbn);
               return;
             }
           } catch (e) {
             console.error("Detection failed", e);
           }
        }
        scanReqRef.current = requestAnimationFrame(renderLoop);
      };
      
      renderLoop();
    } catch (e) {
      console.error("BarcodeDetector init failed", e);
      setScannerSupported(false);
    }
  };

  const simulateScan = () => {
      handleSearch("9780747532743"); 
  }

  // Preview Helper
  const previewImage = previewItem 
    ? getHighResImageUrl(previewItem.volumeInfo.imageLinks?.thumbnail, 'google') 
    : '';

  return (
    <div className="pb-24 min-h-screen bg-gray-50">
      {/* Header / Tabs */}
      <div className="bg-white px-4 pt-12 pb-4 sticky top-0 z-20 shadow-sm">
         <div className="flex p-1 bg-gray-100 rounded-lg mb-4">
             <button 
                onClick={() => setMode('scanner')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex justify-center items-center gap-2 ${mode === 'scanner' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}
             >
                 <ScanLine size={16} />
                 Scannerizza
             </button>
             <button 
                onClick={() => setMode('manual')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex justify-center items-center gap-2 ${mode === 'manual' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}
             >
                 <Search size={16} />
                 Cerca
             </button>
         </div>

         {mode === 'manual' && (
             <div className="relative animate-fade-in">
                 <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                 <input 
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="Titolo, autore o ISBN..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-text"
                 />
                 {query && (
                     <button onClick={() => {setQuery(''); setResults([])}} className="absolute right-3 top-3 text-gray-400">
                         <X size={20} />
                     </button>
                 )}
             </div>
         )}
      </div>

      {/* Content */}
      {mode === 'scanner' ? (
          <div className="relative h-[70vh] w-full bg-black flex flex-col items-center justify-center overflow-hidden animate-fade-in">
              <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover opacity-80" />
              
              <div className="relative z-10 w-64 h-40 border-2 border-white/50 rounded-xl flex flex-col items-center justify-center backdrop-blur-sm bg-white/10">
                  <div className="w-full h-0.5 bg-red-500 animate-pulse absolute top-1/2 transform -translate-y-1/2 shadow-[0_0_10px_red]" />
                  <p className="text-white text-xs font-medium mt-20 bg-black/50 px-3 py-1 rounded-full">Inquadra il codice a barre</p>
              </div>
              
              {startReading && (
                  <div className="absolute top-4 left-0 right-0 flex justify-center z-20">
                      <span className="bg-primary text-white px-4 py-1 rounded-full text-xs font-bold shadow-md">
                          Modalità: Inizia Lettura
                      </span>
                  </div>
              )}

              {!scannerSupported && (
                 <div className="absolute top-16 left-8 right-8 bg-red-500/90 text-white p-3 rounded-lg text-center text-sm flex items-center gap-2 justify-center">
                    <AlertCircle size={16} />
                    <span>Scanner nativo non supportato su questo dispositivo.</span>
                 </div>
              )}
              
              <button 
                onClick={simulateScan}
                className="absolute bottom-8 z-20 bg-white text-black px-6 py-3 rounded-full font-bold shadow-lg active:scale-95 transition-transform"
              >
                  {scannerSupported ? "Scansione Manuale (Simula)" : "Simula Scansione"}
              </button>
          </div>
      ) : (
          <div className="px-4 py-4 animate-fade-in">
              {loading ? (
                  <div className="space-y-4">
                      {[1,2,3].map(i => (
                          <div key={i} className="h-24 bg-white rounded-xl animate-pulse" />
                      ))}
                  </div>
              ) : (
                  <div className="space-y-3">
                      {results.map((item) => {
                          const info = item.volumeInfo;
                          const inLibrary = isBookInLibrary(item.id);
                          // Use helper for list thumbnails too
                          const thumb = getHighResImageUrl(info.imageLinks?.thumbnail, 'google');
                          
                          return (
                            <div 
                                key={item.id} 
                                onClick={() => onPreviewClick(item)}
                                className="bg-white p-3 rounded-xl shadow-sm flex gap-4 active:scale-[0.99] transition-transform cursor-pointer"
                            >
                                <div className="w-16 h-24 bg-gray-200 rounded-lg flex-shrink-0 overflow-hidden">
                                    {thumb ? (
                                        <img src={thumb} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No Cover</div>
                                    )}
                                </div>
                                
                                {/* Text Container */}
                                <div className="flex-1 flex flex-col min-w-0">
                                    <h3 className="font-bold text-text text-base leading-tight line-clamp-2 mb-1" title={info.title}>
                                        {info.title}
                                    </h3>
                                    <p className="text-sm text-subtext truncate" title={info.authors?.join(', ')}>
                                        {info.authors?.join(', ') || 'Autore sconosciuto'}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-0.5">
                                        {info.publishedDate?.substring(0,4)}
                                    </p>
                                    
                                    <div className="mt-auto pt-3 flex gap-2 items-center">
                                        {/* Actions Row - Mini buttons that don't trigger preview */}
                                        <div className="flex-1 flex gap-2">
                                            {/* Lista */}
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); onListClick(item); }}
                                                className="flex-1 py-1.5 rounded-lg text-xs font-bold border border-orange-100 bg-orange-50 text-orange-600 flex items-center justify-center gap-1 active:bg-orange-100 transition-colors"
                                            >
                                                <List size={14} /> Lista
                                            </button>

                                            {/* Libreria */}
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); !inLibrary && onAddClick(item); }}
                                                disabled={inLibrary}
                                                className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${inLibrary ? 'bg-green-100 text-green-700' : 'bg-primary text-white active:bg-blue-700'}`}
                                            >
                                                {inLibrary ? (
                                                    <><Check size={14}/> In Libreria</>
                                                ) : (
                                                    startReading ? <><BookOpen size={14}/> Inizia</> : <><Plus size={14}/> Libreria</>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                          );
                      })}
                      {results.length === 0 && query && !loading && (
                          <div className="text-center py-10 text-gray-400">
                              Nessun risultato trovato per "{query}"
                          </div>
                      )}
                  </div>
              )}
          </div>
      )}

      {/* Preview Modal (Full Screen) */}
      {previewItem && (
          <div className="fixed inset-0 z-50 bg-white animate-slide-up overflow-y-auto pb-32">
              {/* Back Button Header */}
              <div className="absolute top-4 left-4 z-20">
                  <button 
                    onClick={() => setPreviewItem(null)}
                    className="p-2 bg-white/30 backdrop-blur-md rounded-full text-black hover:bg-white/50 transition-colors shadow-sm"
                  >
                      <ArrowLeft size={24} />
                  </button>
              </div>

              {/* Hero Image Section */}
              <div className="relative h-80 w-full overflow-hidden">
                  <div 
                    className="absolute inset-0 bg-cover bg-center blur-xl opacity-50 scale-110"
                    style={{ backgroundImage: `url(${previewImage})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/50 to-white" />
                  
                  <div className="absolute bottom-0 left-0 right-0 flex justify-center transform translate-y-12">
                       <div className="w-40 h-60 rounded-lg shadow-2xl overflow-hidden bg-gray-200 border-4 border-white">
                           <img 
                                src={previewImage} 
                                alt="" 
                                className="w-full h-full object-cover" 
                            />
                       </div>
                  </div>
              </div>

              {/* Content */}
              <div className="px-6 pt-16 pb-10 text-center">
                  <h1 className="text-2xl font-bold text-text leading-tight mb-1">{previewItem.volumeInfo.title}</h1>
                  <p className="text-lg text-subtext font-medium mb-4">{previewItem.volumeInfo.authors?.join(', ')}</p>

                  <div className="flex flex-wrap justify-center gap-3 mb-8">
                       {previewItem.volumeInfo.publishedDate && (
                           <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-600 flex items-center gap-1">
                               <Calendar size={12} /> {previewItem.volumeInfo.publishedDate.substring(0,4)}
                           </span>
                       )}
                       {previewItem.volumeInfo.pageCount && (
                           <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-600 flex items-center gap-1">
                               <Layers size={12} /> {previewItem.volumeInfo.pageCount} pag
                           </span>
                       )}
                  </div>

                  {/* ACTIONS STACK (Matched with BookDetailScreen) */}
                  <div className="flex gap-3 mb-8">
                       {/* List Button */}
                       <button 
                            onClick={() => onListClick(previewItem)}
                            className="flex-1 py-3.5 rounded-xl font-bold text-base border-2 border-orange-100 bg-orange-50 text-orange-600 shadow-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                        >
                            <List size={20} /> Lista
                        </button>

                       {/* Library Button */}
                       <button 
                            onClick={() => !isBookInLibrary(previewItem.id) && onAddClick(previewItem)}
                            disabled={isBookInLibrary(previewItem.id)}
                            className={`flex-1 py-3.5 rounded-xl font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-all ${isBookInLibrary(previewItem.id) ? 'bg-green-100 text-green-700' : 'bg-primary text-white shadow-blue-200/50 active:scale-[0.98]'}`}
                        >
                            {isBookInLibrary(previewItem.id) ? (
                                <><Check size={20} /> Libreria</>
                            ) : (
                                <><Plus size={20} /> Libreria</>
                            )}
                        </button>
                  </div>

                  <div className="text-left bg-gray-50 p-5 rounded-2xl border border-gray-100">
                      <h3 className="font-bold text-gray-800 mb-2">Trama</h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                          {previewItem.volumeInfo.description?.replace(/<[^>]*>/g, '') || 'Nessuna descrizione disponibile.'}
                      </p>
                  </div>
              </div>
          </div>
      )}

      {/* Shelf Selection Modal */}
      {showShelfModal && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center">
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setShowShelfModal(false)} />
              <div className="bg-white rounded-t-3xl w-full max-w-md p-6 z-50 animate-slide-up max-h-[85vh] overflow-y-auto shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-text">Dove posizioniamo questo libro?</h3>
                      <button onClick={() => setShowShelfModal(false)} className="bg-gray-100 p-2 rounded-full text-gray-500 hover:bg-gray-200">
                          <X size={20} />
                      </button>
                  </div>

                  {/* Status Toggle */}
                  <button
                    onClick={() => setIsHistoryMode(!isHistoryMode)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all mb-6 ${isHistoryMode ? 'bg-green-50 border-green-500 shadow-md' : 'bg-white border-gray-200 shadow-sm'}`}
                  >
                      <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isHistoryMode ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
                                <Check size={16} strokeWidth={3} />
                          </div>
                          <div className="text-left">
                              <span className={`font-bold text-base block ${isHistoryMode ? 'text-green-800' : 'text-gray-700'}`}>
                                  {isHistoryMode ? "Già letto" : "Se lo hai già letto seleziona qui"}
                              </span>
                          </div>
                      </div>
                  </button>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                      {libraries.map(lib => (
                          <button
                            key={lib.id}
                            onClick={() => confirmAddBook(lib.id)}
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
                    onClick={() => confirmAddBook(undefined)}
                    className="w-full flex items-center justify-center p-3 bg-white border border-dashed border-gray-300 rounded-xl text-gray-500 font-medium text-sm active:bg-gray-50 gap-2"
                  >
                      <HelpCircle size={16} />
                      <span>Decidi dopo / Non catalogati</span>
                  </button>
              </div>
          </div>
      )}

       {/* List Selection Modal (Reused from BookDetail) */}
       {showListModal && listBookId && (
          <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 sm:p-0">
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setShowListModal(false)} />
              <div className="bg-white rounded-2xl w-full max-w-md p-6 z-50 animate-slide-up shadow-2xl max-h-[80vh] overflow-y-auto">
                  {/* Move input to top to fix keyboard overlap issues */}
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold text-text">Aggiungi a Lista</h3>
                      <button onClick={() => setShowListModal(false)} className="bg-gray-100 p-2 rounded-full text-gray-500 hover:bg-gray-200">
                          <X size={20} />
                      </button>
                  </div>
                  
                  {/* Create New List Input */}
                  <div className="flex gap-2 items-center pb-4 border-b border-gray-100 mb-4">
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

                  <div className="space-y-3 pb-4">
                      {lists.map(list => {
                          const isPresent = list.bookIds.includes(listBookId);
                          return (
                              <button
                                  key={list.id}
                                  onClick={() => toggleBookInList(list.id, listBookId)}
                                  className={`w-full p-4 rounded-xl border flex items-center justify-between transition-all active:scale-[0.98] ${isPresent ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 border-gray-200 text-text'}`}
                              >
                                  <span className="font-bold">{list.name}</span>
                                  {isPresent ? <Check size={20} /> : <Plus size={20} className="text-gray-400" />}
                              </button>
                          )
                      })}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default SearchScreen;