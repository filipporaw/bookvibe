import React, { useState, useRef } from 'react';
import { Settings, ChevronRight, LogOut, Edit2, Camera, X, Check, MoreVertical } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useBooks } from '../context/BooksContext';
import { TimeFilter } from '../types';
import { MOCK_STATS } from '../constants';

const ProfileScreen: React.FC = () => {
  const { userProfile, updateUserProfile, getStats } = useBooks();
  const [isEditing, setIsEditing] = useState(false);
  
  // Stats State
  const [statsFilter, setStatsFilter] = useState<TimeFilter>('year');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Edit Form State
  const [editName, setEditName] = useState(userProfile.name);
  const [editAvatar, setEditAvatar] = useState<string | undefined>(userProfile.avatar);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = getStats(statsFilter);

  const filterLabels: Record<TimeFilter, string> = {
    all: 'Da sempre',
    year: 'Quest\'anno',
    month: 'Questo mese',
    week: 'Questa settimana'
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 5 * 1024 * 1024) {
              setError("L'immagine non deve superare i 5MB");
              return;
          }
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
              setError("Formato non supportato. Usa JPG o PNG.");
              return;
          }

          const reader = new FileReader();
          reader.onloadend = () => {
              setEditAvatar(reader.result as string);
              setError('');
          };
          reader.readAsDataURL(file);
      }
  };

  const handleSaveProfile = () => {
      if (editName.length < 2 || editName.length > 30) {
          setError("Il nome deve essere tra 2 e 30 caratteri");
          return;
      }
      updateUserProfile({ name: editName, avatar: editAvatar });
      setIsEditing(false);
      setError('');
  };

  const handleCancelEdit = () => {
      setEditName(userProfile.name);
      setEditAvatar(userProfile.avatar);
      setIsEditing(false);
      setError('');
  };

  return (
    <div className="pb-24 min-h-screen bg-gray-50 pt-12 px-4" onClick={() => setShowFilterMenu(false)}>
       {/* Profile Header */}
       <div className="flex justify-between items-start mb-8">
           <div className="flex items-center gap-4 flex-1">
               <div className="relative">
                   {userProfile.avatar ? (
                       <img src={userProfile.avatar} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-lg" />
                   ) : (
                       <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-primary to-blue-300 flex items-center justify-center text-white text-2xl font-bold shadow-lg border-2 border-white">
                           {userProfile.name.substring(0, 2).toUpperCase()}
                       </div>
                   )}
               </div>
               <div>
                   <h1 className="text-2xl font-bold text-text line-clamp-1">{userProfile.name}</h1>
                   <p className="text-subtext text-sm">Lettore appassionato</p>
               </div>
           </div>
           <button 
             onClick={() => {
                 setIsEditing(true);
                 setEditName(userProfile.name);
                 setEditAvatar(userProfile.avatar);
             }}
             className="p-2 bg-white rounded-full shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors"
            >
               <Edit2 size={18} className="text-gray-600" />
           </button>
       </div>

       {/* Goal Card (Mock for now, can be made real later) */}
       <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
           <div className="flex justify-between mb-2">
               <h3 className="font-bold text-text">Obiettivo 2025</h3>
               <span className="text-primary font-bold">{stats.booksRead} / 52</span>
           </div>
           <div className="w-full bg-gray-100 rounded-full h-2.5 mb-2">
               <div 
                 className="bg-primary h-2.5 rounded-full transition-all duration-1000" 
                 style={{ width: `${Math.min(100, (stats.booksRead / 52) * 100)}%` }}
               ></div>
           </div>
           <p className="text-xs text-subtext text-right">Continua così!</p>
       </div>

       {/* Real Stats Section */}
       <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
           <div className="flex justify-between items-center mb-4">
               <h3 className="font-bold text-text">Statistiche Lettura</h3>
               <div className="relative">
                    <button 
                        onClick={(e) => { e.stopPropagation(); setShowFilterMenu(!showFilterMenu); }}
                        className="flex items-center gap-1 text-xs font-bold text-primary bg-primary/5 px-2 py-1 rounded-lg"
                    >
                        {filterLabels[statsFilter]} <MoreVertical size={14} />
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
           
           <div className="grid grid-cols-2 gap-4">
               <div className="p-3 bg-gray-50 rounded-xl">
                   <p className="text-xs text-subtext uppercase font-bold">Libri Completati</p>
                   <p className="text-xl font-bold text-text mt-1">{stats.booksRead}</p>
               </div>
               <div className="p-3 bg-gray-50 rounded-xl">
                   <p className="text-xs text-subtext uppercase font-bold">Pagine Totali</p>
                   <p className="text-xl font-bold text-secondary mt-1">{stats.pagesRead}</p>
               </div>
               <div className="p-3 bg-gray-50 rounded-xl">
                   <p className="text-xs text-subtext uppercase font-bold">Media Pagine/Giorno</p>
                   <p className="text-xl font-bold text-text mt-1">{stats.avgPagesPerDay}</p>
               </div>
               <div className="p-3 bg-gray-50 rounded-xl">
                   <p className="text-xs text-subtext uppercase font-bold">Streak Giornaliera</p>
                   <p className="text-xl font-bold text-orange-500 mt-1">{stats.streak} gg</p>
               </div>
           </div>

           {/* Graph (Still using mock for monthly trend as calculating monthly buckets needs more logic) */}
           <div className="h-32 w-full mt-6">
               <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={MOCK_STATS.monthlyReads}>
                       <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9CA3AF'}} />
                       <Tooltip 
                         cursor={{fill: 'transparent'}}
                         contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'}}
                       />
                       <Bar dataKey="count" radius={[4, 4, 4, 4]} fill="#007AFF" />
                   </BarChart>
               </ResponsiveContainer>
           </div>
       </div>

       {/* Menu */}
       <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
           {['Esporta Dati', 'Notifiche', 'Info App'].map((item, i) => (
               <div key={item} className={`p-4 flex justify-between items-center ${i !== 2 ? 'border-b border-gray-50' : ''} active:bg-gray-50`}>
                   <span className="text-text font-medium">{item}</span>
                   <ChevronRight size={18} className="text-gray-300" />
               </div>
           ))}
       </div>
       
       <button className="w-full mt-6 py-3 text-red-500 font-medium flex items-center justify-center gap-2">
           <LogOut size={18} />
           Esci
       </button>

       {/* Edit Profile Modal */}
       {isEditing && (
           <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4">
               <div className="bg-white w-full max-w-md rounded-2xl p-6 animate-slide-up shadow-2xl" onClick={(e) => e.stopPropagation()}>
                   <div className="flex justify-between items-center mb-6">
                       <h3 className="text-xl font-bold text-text">Modifica Profilo</h3>
                       <button onClick={handleCancelEdit} className="bg-gray-100 p-2 rounded-full text-gray-500">
                           <X size={20} />
                       </button>
                   </div>

                   <div className="flex flex-col items-center mb-6">
                       <div className="relative mb-4 group">
                           <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-md">
                               {editAvatar ? (
                                   <img src={editAvatar} alt="Preview" className="w-full h-full object-cover" />
                               ) : (
                                   <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary text-2xl font-bold">
                                       {editName.substring(0,2).toUpperCase()}
                                   </div>
                               )}
                           </div>
                           <button 
                             onClick={() => fileInputRef.current?.click()}
                             className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full shadow-lg border-2 border-white active:scale-95 transition-transform"
                           >
                               <Camera size={16} />
                           </button>
                           <input 
                             type="file" 
                             ref={fileInputRef} 
                             onChange={handleFileChange} 
                             className="hidden" 
                             accept="image/png, image/jpeg, image/webp"
                           />
                       </div>
                       <p className="text-xs text-gray-400">Tocca la fotocamera per cambiare foto</p>
                   </div>

                   <div className="mb-6">
                       <label className="block text-sm font-bold text-gray-700 mb-2">Nome Utente</label>
                       <input 
                           type="text" 
                           value={editName}
                           onChange={(e) => setEditName(e.target.value)}
                           className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-text focus:outline-none focus:ring-2 focus:ring-primary/50"
                           placeholder="Il tuo nome"
                       />
                   </div>

                   {error && (
                       <div className="mb-4 p-3 bg-red-50 text-red-500 text-sm rounded-xl flex items-center gap-2">
                           <X size={14} /> {error}
                       </div>
                   )}

                   <div className="flex gap-3">
                       <button 
                           onClick={handleCancelEdit}
                           className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold"
                       >
                           Annulla
                       </button>
                       <button 
                           onClick={handleSaveProfile}
                           className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-blue-200/50 flex items-center justify-center gap-2"
                       >
                           <Check size={18} /> Salva
                       </button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default ProfileScreen;