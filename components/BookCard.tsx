import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Book } from '../types';
import { getHighResImageUrl } from '../constants';

interface BookCardProps {
  book: Book;
  onClick?: () => void;
  variant?: 'vertical' | 'horizontal';
  fluid?: boolean;
}

const BookCard: React.FC<BookCardProps> = ({ book, onClick, variant = 'vertical', fluid }) => {
  const navigate = useNavigate();
  
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      // Default behavior: go to detail
      navigate(`/book/${book.id}`);
    }
  };

  // Logic to determine best cover with High Res
  let coverUrl = 'https://picsum.photos/128/192?blur=2'; // Default placeholder

  if (book.imageUrl) {
      // Google Books High Res
      coverUrl = getHighResImageUrl(book.imageUrl, 'google') || coverUrl;
  } else if (book.cover_i) {
      // Open Library High Res
      coverUrl = getHighResImageUrl(undefined, 'openlibrary', book.cover_i) || coverUrl;
  }

  if (variant === 'horizontal') {
    return (
      <div 
        onClick={handleClick}
        className="flex bg-white rounded-2xl p-3 shadow-sm border border-gray-100 mb-3 active:scale-[0.98] transition-transform cursor-pointer"
      >
        <img 
          src={coverUrl} 
          alt={book.title} 
          className="w-16 h-24 object-cover rounded-lg shadow-inner bg-gray-200"
          loading="lazy"
        />
        <div className="ml-4 flex flex-col justify-center flex-1">
          <h3 className="font-bold text-text text-lg leading-tight line-clamp-2">{book.title}</h3>
          <p className="text-subtext text-sm mt-1">{book.author_name?.join(', ') || 'Autore sconosciuto'}</p>
          {book.status === 'reading' && (
            <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className="bg-primary h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${book.progress || 0}%` }}
              ></div>
            </div>
          )}
          {book.rating && book.rating > 0 && (
            <div className="flex items-center mt-2">
                <span className="text-yellow-400 text-xs">★</span>
                <span className="text-xs text-gray-500 ml-1">{book.rating}/5</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Vertical Variant (for grids/scrolls)
  // fluid prop removes fixed width and margin to fit in grids
  return (
    <div 
      onClick={handleClick}
      className={`flex flex-col ${fluid ? 'w-full' : 'w-32 mr-4 flex-shrink-0'} cursor-pointer active:opacity-80 transition-opacity`}
    >
      <div className="relative aspect-[2/3] mb-2 rounded-xl overflow-hidden shadow-md bg-gray-100">
        <img 
          src={coverUrl} 
          alt={book.title} 
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {book.status === 'reading' && (
           <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200">
             <div className="bg-primary h-full transition-all duration-500" style={{ width: `${book.progress || 0}%` }} />
           </div>
        )}
      </div>
      <h3 className="font-bold text-text text-sm leading-tight line-clamp-2">{book.title}</h3>
      <p className="text-subtext text-xs mt-0.5 truncate">{book.author_name?.[0] || 'Unknown'}</p>
    </div>
  );
};

export default BookCard;