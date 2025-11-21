
import React, { useState } from 'react';
import { Share2, MoreHorizontal, PlusCircle } from 'lucide-react';

const ListsScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'mine' | 'shared'>('mine');

  const mockLists = [
      { id: 1, title: 'Wishlist', count: 14, color: 'bg-pink-500' },
      { id: 2, title: 'Da leggere Estate 2025', count: 5, color: 'bg-orange-400' },
      { id: 3, title: 'Classici imperdibili', count: 22, color: 'bg-indigo-500' },
  ];

  const sharedLists = [
      { id: 4, title: 'Consigliati da Marco', user: 'Marco R.', date: '2 giorni fa', count: 8 },
      { id: 5, title: 'Top Sci-Fi', user: 'Elena B.', date: '1 settimana fa', count: 12 },
  ];

  return (
    <div className="pb-32 min-h-screen bg-gray-50 pt-12 px-4">
      <h1 className="text-3xl font-bold text-text mb-6">Liste</h1>
      
      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
          <button 
            onClick={() => setActiveTab('mine')}
            className={`pb-3 px-4 font-semibold text-sm relative ${activeTab === 'mine' ? 'text-primary' : 'text-gray-400'}`}
          >
              Le Mie Liste
              {activeTab === 'mine' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
          </button>
          <button 
            onClick={() => setActiveTab('shared')}
            className={`pb-3 px-4 font-semibold text-sm relative ${activeTab === 'shared' ? 'text-primary' : 'text-gray-400'}`}
          >
              Condivise
              {activeTab === 'shared' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
          </button>
      </div>

      <div className="space-y-4">
          {activeTab === 'mine' ? (
              <>
                {mockLists.map(list => (
                    <div key={list.id} className="bg-white p-5 rounded-2xl shadow-sm flex items-center border border-gray-100 active:scale-[0.99] transition-transform">
                        <div className={`w-3 h-12 rounded-full ${list.color} mr-4`} />
                        <div className="flex-1">
                            <h3 className="font-bold text-lg text-text">{list.title}</h3>
                            <p className="text-subtext text-sm">{list.count} libri</p>
                        </div>
                        <button className="p-2 hover:bg-gray-50 rounded-full text-gray-400">
                            <MoreHorizontal size={20} />
                        </button>
                    </div>
                ))}
                <button className="w-full py-4 border-2 border-dashed border-primary/30 rounded-2xl text-primary font-bold flex items-center justify-center gap-2 bg-primary/5 hover:bg-primary/10 transition-colors">
                    <PlusCircle size={20} />
                    Crea Nuova Lista
                </button>
              </>
          ) : (
               <>
                {sharedLists.map(list => (
                    <div key={list.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg text-text">{list.title}</h3>
                            <button className="text-primary">
                                <Share2 size={18} />
                            </button>
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-6 h-6 rounded-full bg-gray-200 text-[10px] flex items-center justify-center font-bold text-gray-600">
                                {list.user.substring(0,2)}
                            </div>
                            <span className="text-xs text-gray-500">{list.user} • {list.date}</span>
                        </div>
                        <div className="flex gap-2">
                             <button className="flex-1 py-2 bg-gray-100 rounded-lg text-xs font-bold text-text hover:bg-gray-200">
                                 Vedi Libri ({list.count})
                             </button>
                             <button className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-bold">
                                 Importa
                             </button>
                        </div>
                    </div>
                ))}
                 <div className="mt-8 p-6 bg-gradient-to-r from-secondary to-purple-600 rounded-2xl text-white text-center shadow-lg shadow-purple-200">
                    <h3 className="font-bold text-lg mb-2">Hai un file lista?</h3>
                    <p className="text-purple-100 text-sm mb-4">Importa una lista JSON condivisa da un amico.</p>
                    <button className="bg-white text-secondary px-6 py-2 rounded-full font-bold text-sm shadow-md active:scale-95 transition-transform">
                        Carica File JSON
                    </button>
                 </div>
              </>
          )}
      </div>
    </div>
  );
};

export default ListsScreen;
