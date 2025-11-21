
import React, { useState } from 'react';
import { useBooks } from '../context/BooksContext';
import { Plus, ChevronRight, Book as BookIcon, Armchair, Briefcase, Bed, X, Check, Library as LibraryIcon, Sun, Coffee, Bookmark } from 'lucide-react';
import BookCard from '../components/BookCard';
import { Library } from '../types';

const LibraryScreen: React.FC = () => {
  const { libraries, getBooksByShelf, books, addLibrary, removeBook } = useBooks();
  const [selectedLib, setSelectedLib] = useState<string | null>(null);
  
  // New Library Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newLibName, setNewLibName] = useState('');
  const [newLibIcon, setNewLibIcon] = useState('book');
  const [newLibColor, setNewLibColor] = useState('bg-blue-500');

  // Icons available for selection
  const AVAILABLE_ICONS = [
      { id: 'book', icon: BookIcon },
      { id: 'armchair', icon: Armchair },
      { id: 'briefcase', icon: Briefcase },
      { id: 'bed', icon: Bed },
      { id: 'library', icon: LibraryIcon },
      { id: 'sun', icon: Sun },
      { id: 'coffee', icon: Coffee },
      { id: 'bookmark', icon: Bookmark },
  ];

  // Colors available
  const AVAILABLE_COLORS = [
      'bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 
      'bg-red-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500', 'bg-gray-800'
  ];

  const getIcon = (name: string, size = 20, color = "text-white") => {
      const FoundIcon = AVAILABLE_ICONS.find(i => i.id === name)?.icon || BookIcon;
      return <FoundIcon size={size} className={color} />;
  }

  const handleCreateLibrary = () => {
      if (!newLibName.trim()) return;
      
      const newLibrary: Library = {
          id: `lib-${Date.now()}`,
          name: newLibName,
          icon: newLibIcon,
          color: newLibColor 
      };
      
      addLibrary(newLibrary);
      setNewLibName('');
      setNewLibIcon('book');
      setIsCreateModalOpen(false);
  };

  // Filter logic: Only show books that have NO shelf AND are NOT in wishlist
  // Wishlist items should only appear in ListsScreen
  const unsortedBooks = books.filter(b => !b.shelfId && b.status !== 'wishlist');

  // --- Detail View of a Shelf ---
  if (selectedLib) {
      const isUnsorted = selectedLib === 'unsorted';
      const lib = isUnsorted ? { name: 'Non catalogati', id: 'unsorted' } : libraries.find(l => l.id === selectedLib);
      const shelfBooks = isUnsorted ? unsortedBooks : getBooksByShelf(selectedLib);

      return (
          <div className="pb-32 min-h-screen bg-white animate-fade-in">
              <header className="px-4 py-4 border-b border-gray-100 flex items-center bg-white sticky top-0 z-10">
                  <button onClick={() => setSelectedLib(null)} className="text-primary font-medium text-sm mr-4 flex items-center gap-1">
                      <ChevronRight className="rotate-180" size={16} /> Indietro
                  </button>
                  <h1 className="text-lg font-bold flex-1 text-center mr-16 truncate">{lib?.name}</h1>
              </header>
              
              {/* Search within library could go here */}
              
              <div className="p-4 grid grid-cols-3 gap-4">
                {shelfBooks.map(book => (
                    <div key={book.id} className="w-full">
                        <BookCard book={book} variant="vertical" />
                    </div>
                ))}
                 {shelfBooks.length === 0 && (
                     <div className="col-span-3 text-center py-20 text-gray-400">
                         Questa libreria è vuota.
                     </div>
                 )}
              </div>
          </div>
      )
  }

  // --- Main Library List View ---
  return (
    <div className="pb-32 p-4 pt-12 relative min-h-screen bg-gray-50 flex flex-col">
      <h1 className="text-3xl font-bold text-text mb-6">Le mie Librerie</h1>
      
      <div className="grid grid-cols-1 gap-4 mb-6">
        {libraries.map(lib => {
            const count = getBooksByShelf(lib.id).length;
            // Fallback color if not present in old data
            const bgColor = lib.color || 'bg-blue-500'; 
            
            return (
                <div 
                    key={lib.id} 
                    onClick={() => setSelectedLib(lib.id)}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center active:scale-[0.98] transition-transform cursor-pointer group"
                >
                    <div className={`w-12 h-12 rounded-xl ${bgColor} flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow`}>
                        {getIcon(lib.icon)}
                    </div>
                    <div className="ml-4 flex-1">
                        <h3 className="font-bold text-lg text-text">{lib.name}</h3>
                        <p className="text-sm text-subtext">{count} libri</p>
                    </div>
                    <ChevronRight className="text-gray-300" />
                </div>
            )
        })}
        
        {/* Unsorted / General Pile */}
         <div 
            onClick={() => setSelectedLib('unsorted')}
            className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center opacity-80"
        >
            <div className="w-12 h-12 rounded-xl bg-gray-400 flex items-center justify-center shadow-inner">
                <BookIcon size={20} className="text-white" />
            </div>
            <div className="ml-4 flex-1">
                <h3 className="font-bold text-lg text-gray-700">Non catalogati</h3>
                <p className="text-sm text-subtext">{unsortedBooks.length} libri</p>
            </div>
             <ChevronRight className="text-gray-300" />
        </div>
      </div>

      {/* Floating Action Button for new Library */}
      <button 
        onClick={() => setIsCreateModalOpen(true)}
        className="w-full py-4 rounded-xl border-2 border-dashed border-gray-300 text-gray-400 font-bold flex items-center justify-center gap-2 hover:bg-white hover:border-primary hover:text-primary transition-all bg-gray-50 mt-auto"
      >
          <Plus size={24} />
          Nuova Libreria
      </button>

      {/* Create Library Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 sm:p-0">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsCreateModalOpen(false)} />
            <div className="bg-white rounded-2xl w-full max-w-md p-6 z-50 animate-slide-up shadow-2xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-text">Nuova Libreria</h3>
                    <button onClick={() => setIsCreateModalOpen(false)} className="bg-gray-100 p-2 rounded-full text-gray-500 hover:bg-gray-200">
                        <X size={20} />
                    </button>
                </div>

                {/* Name Input */}
                <div className="mb-6">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Nome Libreria</label>
                    <input 
                        type="text" 
                        value={newLibName}
                        onChange={(e) => setNewLibName(e.target.value)}
                        placeholder="Es. Letture Estive"
                        className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:ring-2 focus:ring-primary/50"
                        autoFocus
                    />
                </div>

                {/* Icon Picker */}
                <div className="mb-6">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Scegli Icona</label>
                    <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                        {AVAILABLE_ICONS.map(({id, icon: Icon}) => (
                            <button
                                key={id}
                                onClick={() => setNewLibIcon(id)}
                                className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all border-2 ${newLibIcon === id ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 border-transparent text-gray-400'}`}
                            >
                                <Icon size={24} />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Color Picker */}
                <div className="mb-8">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Colore Sfondo</label>
                    <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                        {AVAILABLE_COLORS.map((color) => (
                            <button
                                key={color}
                                onClick={() => setNewLibColor(color)}
                                className={`w-10 h-10 rounded-full flex-shrink-0 transition-all flex items-center justify-center ${color} ${newLibColor === color ? 'ring-4 ring-gray-200 scale-110' : ''}`}
                            >
                                {newLibColor === color && <Check size={16} className="text-white" />}
                            </button>
                        ))}
                    </div>
                </div>

                <button 
                    onClick={handleCreateLibrary}
                    disabled={!newLibName.trim()}
                    className="w-full py-4 bg-primary text-white rounded-xl font-bold shadow-lg shadow-blue-200/50 active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Crea Libreria
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default LibraryScreen;
