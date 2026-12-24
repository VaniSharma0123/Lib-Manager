import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Search, SlidersHorizontal } from 'lucide-react';

export default function Dashboard({ role, books, borrowals, users, onNavigate, onAddBook, onOpenBook }) {
  const [query, setQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const activeMembers = users.filter((user) => user.role === 'member').length;
  const totalCopyCount = books.reduce((total, book) => total + (book.totalCopies || 1), 0);
  const borrowedCount = books.reduce((total, book) => total + (book.borrowedCopies || 0), 0);
  const overdueCount = borrowals.filter((item) => item.status === 'borrowed' && new Date(item.dueAt) < new Date()).length;
  const stats = [
    { label: 'Total Copies', value: String(totalCopyCount), change: 'Live', up: true, color: 'green' },
    { label: 'Books Borrowed', value: String(borrowedCount), change: 'Live', up: true, color: 'orange' },
    { label: 'Active Members', value: String(activeMembers), change: 'Live', up: true, color: 'blue' },
    { label: 'Overdue', value: String(overdueCount), change: 'Live', up: overdueCount === 0, color: 'red' }
  ];
  const visibleBooks = books
    .filter((book) => !availableOnly || (book.availableCopies ?? (book.available ? 1 : 0)) > 0)
    .filter((book) => {
      const author = typeof book.author === 'object' ? book.author?.name : book.author;
      return `${book.title} ${author || ''}`.toLowerCase().includes(query.toLowerCase());
    })
    .slice(0, 4);
  return (
    <main className="main-content">
      <header className="page-header">
        <div><p className="eyebrow">{today.toUpperCase()}</p><h1>Library overview</h1></div>
        {role === 'librarian' && <button className="primary-button" onClick={onAddBook}><Plus size={18} /> Add New Book</button>}
      </header>

      {role === 'librarian' && (
        <section className="stats-grid">
          {stats.map((stat) => (
            <article className="stat-card" key={stat.label}>
              <div className={`stat-icon ${stat.color}`}><BookGlyph /></div>
              <div><p>{stat.label}</p><strong>{stat.value}</strong></div>
              <span className={`trend ${stat.up ? 'positive' : 'negative'}`}>
                {stat.up ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{stat.change}
              </span>
            </article>
          ))}
        </section>
      )}

      <section className="collection-section">
        <div className="section-heading">
          <div><h2>Recent Books</h2><p>{role === 'librarian' ? 'Your latest catalogue additions' : 'Explore the collection'}</p></div>
          <div className="table-actions">
            <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search books..." /></label>
            <button className={`filter-button ${availableOnly ? 'active' : ''}`} onClick={() => setAvailableOnly((value) => !value)}><SlidersHorizontal size={17} /> {availableOnly ? 'Available only' : 'Filters'}</button>
          </div>
        </div>
        <div className="book-grid">
          {visibleBooks.map((book) => (
            <article className="book-card" key={book._id || book.id} onClick={() => onOpenBook(book)}>
              <div className="cover-wrap">
                {book.coverUrl ? <img src={book.coverUrl} alt={book.title} /> : <div className="detail-cover-placeholder">No cover</div>}
                <span className={`availability ${(book.availableCopies ?? (book.available ? 1 : 0)) > 0 ? 'available' : 'borrowed'}`}>
                  {book.availableCopies ?? (book.available ? 1 : 0)} / {book.totalCopies || 1} available
                </span>
              </div>
              <div className="book-info">
                <h3>{book.title}</h3>
                <p>{typeof book.author === 'object' ? book.author?.name : book.author}</p>
                <div><span>{typeof book.genre === 'object' ? book.genre?.name : book.genre}</span><button aria-label={`Open ${book.title}`}>→</button></div>
              </div>
            </article>
          ))}
        </div>
        <button className="view-all" onClick={() => onNavigate('books')}>View all books <span>→</span></button>
      </section>
    </main>
  );
}

function BookGlyph() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>;
}
