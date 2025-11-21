import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { BooksProvider } from './context/BooksContext';
import BottomNav from './components/BottomNav';
import HomeScreen from './screens/HomeScreen';
import LibraryScreen from './screens/LibraryScreen';
import SearchScreen from './screens/SearchScreen';
import ListsScreen from './screens/ListsScreen';
import ProfileScreen from './screens/ProfileScreen';
import BookDetailScreen from './screens/BookDetailScreen';

// Componente wrapper per gestire le gesture globali
const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Gesture State per Swipe Back
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(0); // Reset
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    
    // Swipe da sinistra a destra (Right Swipe) -> Torna indietro
    // Solo se non siamo nella Home e lo swipe parte dal bordo sinistro (zona sicura < 50px)
    if (isRightSwipe && touchStart < 50 && location.pathname !== '/') {
       navigate(-1);
    }
  };

  return (
    <div 
      className="min-h-screen bg-background font-sans max-w-md mx-auto relative shadow-2xl border-x border-gray-200 flex flex-col"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className="flex-1 w-full">
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/library" element={<LibraryScreen />} />
          <Route path="/search" element={<SearchScreen />} />
          <Route path="/lists" element={<ListsScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/book/:id" element={<BookDetailScreen />} />
        </Routes>
      </div>
      <BottomNav />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <BooksProvider>
      <Router>
        <AppContent />
      </Router>
    </BooksProvider>
  );
};

export default App;