import { useState } from 'react';
import { Plus, Search, SlidersHorizontal, Trash2, Pencil } from 'lucide-react';

export default function Books({ role, books, activeBorrowals, onAddBook, onOpenBook, onEditBook, onDeleteBook, onBorrow }) {
  const [query, setQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const visibleBooks = books
    .filter((book) => !availableOnly || (book.availableCopies ?? (book.available ? 1 : 0)) > 0)
    .filter((book) => {
      const author = typeof book.author === 'object' ? book.author?.name : book.author;
      const genre = typeof book.genre === 'object' ? book.genre?.name : book.genre;
      return `${book.title} ${author || ''} ${genre || ''}`.toLowerCase().includes(query.toLowerCase());
    });
  return (
    <main className="main-content">
      <header className="page-header">
        <div><p className="eyebrow">CATALOGUE</p><h1>Books</h1></div>
        {role === 'librarian' && <button className="primary-button" onClick={onAddBook}><Plus size={18} /> Add New Book</button>}
      </header>
      <div className="section-heading standalone">
        <div><h2>All Books</h2><p>{visibleBooks.length} title{visibleBooks.length === 1 ? '' : 's'} in the collection{role === 'member' ? ` · ${activeBorrowals}/4 active borrowals` : ''}</p></div>
        <div className="table-actions">
          <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, author or genre..." /></label>
          <button className={`filter-button ${availableOnly ? 'active' : ''}`} onClick={() => setAvailableOnly((value) => !value)}><SlidersHorizontal size={17} /> {availableOnly ? 'Available only' : 'Filters'}</button>
        </div>
      </div>
      <div className="book-grid expanded">
        {visibleBooks.map((book) => (
          <article className="book-card" key={book._id || book.id}>
            <div className="cover-wrap">{book.coverUrl ? <img src={book.coverUrl} alt={book.title} /> : <div className="detail-cover-placeholder">No cover</div>}<span className={`availability ${(book.availableCopies ?? (book.available ? 1 : 0)) > 0 ? 'available' : 'borrowed'}`}>{book.availableCopies ?? (book.available ? 1 : 0)} / {book.totalCopies || 1} available</span></div>
            <div className="book-info"><h3>{book.title}</h3><p>{typeof book.author === 'object' ? book.author?.name : book.author}</p><div><span>{typeof book.genre === 'object' ? book.genre?.name : book.genre}</span><button aria-label={`Open ${book.title}`} onClick={() => onOpenBook(book)}>→</button></div>{role === 'member' && <button className="card-borrow-button" disabled={(book.availableCopies ?? (book.available ? 1 : 0)) <= 0 || activeBorrowals >= 4} onClick={() => onBorrow(book)}>{activeBorrowals >= 4 ? 'Limit reached' : (book.availableCopies ?? (book.available ? 1 : 0)) > 0 ? 'Borrow' : 'Unavailable'}</button>}</div>
            {role === 'librarian' && <div className="book-admin-actions"><button aria-label={`Edit ${book.title}`} onClick={() => onEditBook(book)}><Pencil size={14} /></button><button aria-label={`Delete ${book.title}`} onClick={() => onDeleteBook(book)}><Trash2 size={14} /></button></div>}
          </article>
        ))}
      </div>
    </main>
  );
}
