import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './sections/@dashboard/app/Dashboard.jsx';
import Books from './sections/@dashboard/book/Books.jsx';
import Login from './sections/auth/login/Login.jsx';
import Signup from './sections/auth/signup/Signup.jsx';
import { api } from './utils/api';
import { demoBooks } from './constants';
import { Plus, Upload, X } from 'lucide-react';

const demoAuthors = [
  ['Matt Haig', 'The Midnight Library', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80'],
  ['James Clear', 'Atomic Habits', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'],
  ['Paulo Coelho', 'The Alchemist', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80']
];

export default function App() {
  const [active, setActive] = useState('dashboard');
  const [authView, setAuthView] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [genres, setGenres] = useState([]);
  const [users, setUsers] = useState([]);
  const [borrowals, setBorrowals] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [showAuthor, setShowAuthor] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [showGenre, setShowGenre] = useState(false);
  const [editingGenre, setEditingGenre] = useState(null);
  const [showUser, setShowUser] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionError, setActionError] = useState('');

  const navigate = (page) => setActive(page);
  const role = currentUser?.role || 'member';

  useEffect(() => {
    api('/auth/me')
      .then((user) => setCurrentUser(user))
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.isDemo) {
      setBooks(demoBooks);
      setAuthors(demoAuthors.map(([name, detail, photoUrl]) => ({ _id: name, name, biography: detail, photoUrl })));
      setGenres([
        { _id: 'Fiction', name: 'Fiction', description: 'Stories and novels' },
        { _id: 'Science', name: 'Science', description: 'Scientific subjects' },
        { _id: 'Finance', name: 'Finance', description: 'Money and investing' },
        { _id: 'Self Development', name: 'Self Development', description: 'Personal growth' }
      ]);
      setUsers([
        { _id: 'demo-member', name: 'Sarah Chen', email: 'sarah@lib-manager.demo', role: 'member' },
        { _id: 'demo-librarian', name: 'Alex Morgan', email: 'alex@lib-manager.demo', role: 'librarian' }
      ]);
      setBorrowals([
        { _id: 'demo-borrowal', member: { name: 'Sarah Chen' }, book: demoBooks[2], borrowedAt: new Date().toISOString(), dueAt: new Date(Date.now() + 7 * 86400000).toISOString(), status: 'borrowed' }
      ]);
      return;
    }
    Promise.all([
      api('/books'),
      api('/authors'),
      api('/genres'),
      role === 'librarian' ? api('/users') : Promise.resolve([]),
      api('/borrowals')
    ]).then(([bookRows, authorRows, genreRows, userRows, borrowalRows]) => {
      setBooks(bookRows);
      setAuthors(authorRows);
      setGenres(genreRows);
      setUsers(userRows);
      setBorrowals(borrowalRows);
    }).catch((error) => window.alert(`Could not load library data: ${error.message}`));
  }, [currentUser, role, refreshKey]);

  const enterDemo = async (demoRole) => {
    try {
      const user = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: demoRole === 'librarian' ? 'librarian@lib-manager.com' : 'member@lib-manager.com',
          password: 'demo123'
        })
      });
      setCurrentUser(user);
      setActive('dashboard');
    } catch (error) {
      window.alert(error.message || 'Demo accounts are unavailable. Start the server and MongoDB.');
    }
  };

  const refreshLibrary = () => setRefreshKey((value) => value + 1);

  const createBook = async (payload) => {
    if (currentUser.isDemo) {
      const authorName = payload.authorName.trim();
      const genreName = payload.genreName.trim();
      let author = authors.find((item) => item.name.toLowerCase() === authorName.toLowerCase());
      let genre = genres.find((item) => item.name.toLowerCase() === genreName.toLowerCase());
      if (!author) {
        author = { _id: `author-${Date.now()}`, name: authorName, biography: '', photoUrl: '' };
        setAuthors((items) => [...items, author]);
      }
      if (!genre) {
        genre = { _id: `genre-${Date.now()}`, name: genreName, description: '' };
        setGenres((items) => [...items, genre]);
      }
      setBooks((items) => [{
        id: `demo-${Date.now()}`,
        _id: `demo-${Date.now()}`,
        title: payload.title,
        isbn: payload.isbn,
        description: payload.description,
        coverUrl: payload.coverUrl,
        author,
        genre,
        available: true,
        totalCopies: Number(payload.totalCopies) || 5,
        borrowedCopies: 0,
        availableCopies: Number(payload.totalCopies) || 5
      }, ...items]);
      setShowAdd(false);
      return;
    }
    let author = authors.find((item) => item.name.toLowerCase() === payload.authorName.trim().toLowerCase());
    if (!author) author = await api('/authors', { method: 'POST', body: JSON.stringify({ name: payload.authorName.trim(), biography: '' }) });
    let genre = genres.find((item) => item.name.toLowerCase() === payload.genreName.trim().toLowerCase());
    if (!genre) genre = await api('/genres', { method: 'POST', body: JSON.stringify({ name: payload.genreName.trim(), description: '' }) });
    const form = new FormData();
    form.append('title', payload.title);
    form.append('isbn', payload.isbn);
    form.append('author', author._id);
    form.append('genre', genre._id);
    form.append('description', payload.description);
    form.append('totalCopies', String(payload.totalCopies || 5));
    if (payload.image) form.append('image', payload.image);
    await api('/books', { method: 'POST', body: form });
    setShowAdd(false);
    refreshLibrary();
  };

  const deleteBook = async (book) => {
    if (!window.confirm(`Delete "${book.title}"?`)) return;
    if (currentUser.isDemo) {
      setBooks((items) => items.filter((item) => (item._id || item.id) !== (book._id || book.id)));
      return;
    }
    await api(`/books/${book._id}`, { method: 'DELETE' });
    refreshLibrary();
  };

  const updateBook = async (payload) => {
    if (currentUser.isDemo) {
      setBooks((items) => items.map((item) => (item._id || item.id) === payload._id ? {
        ...item,
        title: payload.title,
        isbn: payload.isbn,
        description: payload.description,
        author: { name: payload.authorName },
        genre: { name: payload.genreName },
        totalCopies: payload.totalCopies,
        availableCopies: Math.max(0, payload.totalCopies - (item.borrowedCopies || 0)),
        available: payload.totalCopies > (item.borrowedCopies || 0)
      } : item));
      setEditingBook(null);
      return;
    }
    if (payload.image || payload.authorName || payload.genreName) {
      let author = authors.find((item) => item.name.toLowerCase() === payload.authorName.trim().toLowerCase());
      if (!author) author = await api('/authors', { method: 'POST', body: JSON.stringify({ name: payload.authorName.trim(), biography: '' }) });
      let genre = genres.find((item) => item.name.toLowerCase() === payload.genreName.trim().toLowerCase());
      if (!genre) genre = await api('/genres', { method: 'POST', body: JSON.stringify({ name: payload.genreName.trim(), description: '' }) });
      const form = new FormData();
      form.append('title', payload.title);
      form.append('isbn', payload.isbn);
      form.append('author', author._id);
      form.append('genre', genre._id);
      form.append('description', payload.description);
      form.append('totalCopies', String(payload.totalCopies));
      if (payload.image) form.append('image', payload.image);
      await api(`/books/${payload._id}`, { method: 'PUT', body: form });
    } else {
      await api(`/books/${payload._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    }
    setEditingBook(null);
    refreshLibrary();
  };

  const saveAuthor = async (payload) => {
    const form = new FormData();
    form.append('name', payload.name);
    form.append('biography', payload.biography);
    if (payload.image) form.append('image', payload.image);
    if (editingAuthor) {
      await api(`/authors/${editingAuthor._id}`, { method: 'PUT', body: form });
      setEditingAuthor(null);
    } else {
      await api('/authors', { method: 'POST', body: form });
      setShowAuthor(false);
    }
    refreshLibrary();
  };

  const deleteAuthor = async (author) => {
    if (!window.confirm(`Delete "${author.name}"?`)) return;
    await api(`/authors/${author._id}`, { method: 'DELETE' });
    refreshLibrary();
  };

  const saveGenre = async (payload) => {
    const body = JSON.stringify(payload);
    if (editingGenre) {
      await api(`/genres/${editingGenre._id}`, { method: 'PUT', body });
      setEditingGenre(null);
    } else {
      await api('/genres', { method: 'POST', body });
      setShowGenre(false);
    }
    refreshLibrary();
  };

  const deleteGenre = async (genre) => {
    if (!window.confirm(`Delete "${genre.name}"?`)) return;
    await api(`/genres/${genre._id}`, { method: 'DELETE' });
    refreshLibrary();
  };

  const saveUser = async (payload) => {
    await api('/users', { method: 'POST', body: JSON.stringify(payload) });
    setShowUser(false);
    refreshLibrary();
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete "${user.name}"?`)) return;
    await api(`/users/${user._id}`, { method: 'DELETE' });
    refreshLibrary();
  };

  const createBorrowal = async (book) => {
    setSelectedBook(null);
    setActionError('');
    try {
      if ((book.availableCopies ?? (book.available ? 1 : 0)) <= 0) {
        setActionError('All copies of this book are currently borrowed.');
        return;
      }
      if (currentUser.isDemo) {
        const activeCount = borrowals.filter((item) => item.status === 'borrowed' && item.member?.name === currentUser.name).length;
        if (activeCount >= 4) {
          setActionError('You can have no more than 4 active borrowals.');
          return;
        }
        setBooks((items) => items.map((item) => {
          if ((item._id || item.id) !== (book._id || book.id)) return item;
          const availableCopies = Math.max(0, (item.availableCopies ?? (item.available ? 1 : 0)) - 1);
          return { ...item, borrowedCopies: (item.borrowedCopies || 0) + 1, availableCopies, available: availableCopies > 0 };
        }));
        setBorrowals((items) => [{
          _id: `demo-borrowal-${Date.now()}`,
          member: { name: currentUser.name },
          book,
          borrowedAt: new Date().toISOString(),
          dueAt: new Date(Date.now() + 14 * 86400000).toISOString(),
          status: 'borrowed'
        }, ...items]);
        return;
      }
      await api('/borrowals', { method: 'POST', body: JSON.stringify({ book: book._id }) });
      refreshLibrary();
    } catch (error) {
      setActionError(error.message || 'Could not create the borrowal.');
    }
  };

  const closeBorrowal = async (borrowal) => {
    if (currentUser.isDemo) {
      setBorrowals((items) => items.map((item) => item._id === borrowal._id ? { ...item, status: 'returned', returnedAt: new Date().toISOString() } : item));
      setBooks((items) => items.map((item) => {
        if (item.title !== borrowal.book.title) return item;
        const totalCopies = item.totalCopies || 5;
        const borrowedCopies = Math.max(0, (item.borrowedCopies || 0) - 1);
        const availableCopies = totalCopies - borrowedCopies;
        return { ...item, totalCopies, borrowedCopies, availableCopies, available: availableCopies > 0 };
      }));
      return;
    }
    await api(`/borrowals/${borrowal._id}/close`, { method: 'PATCH' });
    refreshLibrary();
  };

  const saveProfile = async (payload) => {
    const updatedUser = await api('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    setCurrentUser(updatedUser);
    return updatedUser;
  };

  const logout = async () => {
    if (currentUser?.isDemo) {
      setCurrentUser(null);
    } else {
      try {
        await api('/auth/logout', { method: 'POST' });
      } finally {
        setCurrentUser(null);
      }
    }
    setActive('dashboard');
    setAuthView('login');
  };

  if (authLoading) {
    return <main className="auth-loading">Loading library...</main>;
  }

  if (!currentUser) {
    if (authView === 'signup') {
      return (
        <Signup
          onSignup={setCurrentUser}
          onSwitchToLogin={() => setAuthView('login')}
          onTryDemo={enterDemo}
        />
      );
    }
    return (
      <Login
        onLogin={setCurrentUser}
        onSwitchToSignup={() => setAuthView('signup')}
        onTryDemo={enterDemo}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar active={active} onNavigate={navigate} role={role} currentUser={currentUser} onLogout={logout} onViewProfile={() => setShowProfile(true)} />
      <div className="workspace">
        <Topbar role={role} currentUser={currentUser} />
        {actionError && <div className="action-notice" role="alert">{actionError}<button onClick={() => setActionError('')} aria-label="Dismiss message"><X size={15} /></button></div>}
        {active === 'dashboard' && <Dashboard role={role} books={books} borrowals={borrowals} users={users} onNavigate={navigate} onAddBook={() => setShowAdd(true)} onOpenBook={setSelectedBook} />}
        {active === 'books' && <Books role={role} books={books} activeBorrowals={borrowals.filter((item) => item.status === 'borrowed').length} onAddBook={() => setShowAdd(true)} onOpenBook={setSelectedBook} onEditBook={setEditingBook} onDeleteBook={deleteBook} onBorrow={createBorrowal} />}
        {active === 'authors' && <SimpleGridPage title="Authors" items={authors} role={role} onAdd={() => setShowAuthor(true)} onEdit={setEditingAuthor} onDelete={deleteAuthor} onViewAuthor={setSelectedAuthor} />}
        {active === 'genres' && <GenrePage items={genres} role={role} onAdd={() => setShowGenre(true)} onEdit={setEditingGenre} onDelete={deleteGenre} />}
        {active === 'users' && <UsersPage items={users} role={role} onAdd={() => setShowUser(true)} onDelete={deleteUser} />}
        {active === 'borrowals' && <BorrowalsPage role={role} items={borrowals} onClose={closeBorrowal} />}
        {active === 'settings' && <SettingsPage currentUser={currentUser} onSave={saveProfile} />}
      </div>
      {showAdd && <AddBookModal authors={authors} genres={genres} onClose={() => setShowAdd(false)} onSubmit={createBook} />}
      {editingBook && <EditBookModal book={editingBook} authors={authors} genres={genres} onClose={() => setEditingBook(null)} onSubmit={updateBook} />}
      {(showAuthor || editingAuthor) && <AuthorModal author={editingAuthor} onClose={() => { setShowAuthor(false); setEditingAuthor(null); }} onSubmit={saveAuthor} />}
      {(showGenre || editingGenre) && <GenreModal genre={editingGenre} onClose={() => { setShowGenre(false); setEditingGenre(null); }} onSubmit={saveGenre} />}
      {showUser && <UserModal onClose={() => setShowUser(false)} onSubmit={saveUser} />}
      {showProfile && <ProfileModal user={currentUser} onClose={() => setShowProfile(false)} />}
      {selectedAuthor && <AuthorProfileModal author={selectedAuthor} onClose={() => setSelectedAuthor(null)} />}
      {selectedBook && <BookDetailModal book={selectedBook} role={role} activeBorrowals={borrowals.filter((item) => item.status === 'borrowed').length} onClose={() => setSelectedBook(null)} onBorrow={createBorrowal} />}
    </div>
  );
}

function Topbar({ role, currentUser }) {
  return (
    <header className="topbar">
      <div className="topbar-actions">
        <div className="role-toggle" title={currentUser.email}>
          {role === 'librarian' ? 'Librarian account' : 'Member account'}
        </div>
      </div>
    </header>
  );
}

function SimpleGridPage({ title, items, role, onAdd, onEdit, onDelete, onViewAuthor }) {
  return (
    <main className="main-content">
      <header className="page-header"><div><p className="eyebrow">LIBRARY DIRECTORY</p><h1>{title}</h1></div>{role === 'librarian' && <button className="primary-button" onClick={onAdd}><Plus size={18} /> Add Author</button>}</header>
      <div className="people-grid">
        {items.map((item) => (
          <article className="person-card" key={item._id || item.name}>
            {item.photoUrl ? <img src={item.photoUrl} alt={item.name} /> : <div className="avatar author-avatar">{item.name?.slice(0, 1)}</div>}
            <div><h3>{item.name}</h3><p>{item.biography || 'Library author'}</p><button onClick={() => onViewAuthor(item)}>View profile →</button>{role === 'librarian' && <div className="card-admin-actions"><button onClick={() => onEdit(item)}>Edit</button><button onClick={() => onDelete(item)}>Delete</button></div>}</div>
          </article>
        ))}
      </div>
    </main>
  );
}

function GenrePage({ items, role, onAdd, onEdit, onDelete }) {
  return (
    <main className="main-content">
      <header className="page-header"><div><p className="eyebrow">COLLECTION</p><h1>Genres</h1></div>{role === 'librarian' && <button className="primary-button" onClick={onAdd}><Plus size={18} /> Add Genre</button>}</header>
      <div className="genre-grid">{items.map((item) => <article className="genre-card" key={item._id || item.name}><div className="genre-icon"><span /></div><h3>{item.name}</h3><p>{item.description || 'Browse this collection'}</p>{role === 'librarian' && <div className="card-admin-actions"><button onClick={() => onEdit(item)}>Edit</button><button onClick={() => onDelete(item)}>Delete</button></div>}</article>)}</div>
    </main>
  );
}

function UsersPage({ items, role, onAdd, onDelete }) {
  return (
    <main className="main-content">
      <header className="page-header"><div><p className="eyebrow">MEMBERSHIP</p><h1>Users</h1></div>{role === 'librarian' && <button className="primary-button" onClick={onAdd}><Plus size={18} /> Add User</button>}</header>
      <div className="data-table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th>{role === 'librarian' && <th />}</tr></thead><tbody>{items.map((item) => {
        const initials = item.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
        return <tr key={item._id}><td><div className="table-user"><span className="avatar">{initials}</span><strong>{item.name}</strong></div></td><td>{item.email}</td><td><span className="role-pill">{item.role === 'librarian' ? 'Librarian' : 'Member'}</span></td><td><span className="status-dot">Active</span></td>{role === 'librarian' && <td><button className="table-action danger" onClick={() => onDelete(item)}>Delete</button></td>}</tr>;
      })}</tbody></table></div>
    </main>
  );
}

function BorrowalsPage({ role, items, onClose }) {
  return (
    <main className="main-content">
      <header className="page-header"><div><p className="eyebrow">CIRCULATION</p><h1>Borrowals</h1></div></header>
      <div className="data-table-wrap"><table><thead><tr><th>Book</th>{role === 'librarian' && <th>Member</th>}<th>Borrowed</th><th>Due Date</th><th>Status</th>{role === 'librarian' && <th />}</tr></thead><tbody>{items.map((item) => {
        const bookTitle = item.book?.title || 'Unknown book';
        const overdue = item.status === 'borrowed' && new Date(item.dueAt) < new Date();
        const status = item.status === 'returned' ? 'Returned' : overdue ? 'Overdue' : 'Borrowed';
        return <tr key={item._id}><td><strong>{bookTitle}</strong></td>{role === 'librarian' && <td>{item.member?.name || 'Member'}</td>}<td>{new Date(item.borrowedAt).toLocaleDateString()}</td><td>{new Date(item.dueAt).toLocaleDateString()}</td><td><span className={`borrowal-status ${status.toLowerCase()}`}>{status}</span></td>{role === 'librarian' && <td>{item.status === 'borrowed' ? <button className="table-action" onClick={() => onClose(item)}>Mark returned</button> : '—'}</td>}</tr>;
      })}</tbody></table></div>
    </main>
  );
}

function AddBookModal({ authors, genres, onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [isbn, setIsbn] = useState('');
  const [totalCopies, setTotalCopies] = useState('5');
  const [authorName, setAuthorName] = useState('');
  const [genreName, setGenreName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({ title, isbn, totalCopies, authorName, genreName, description, image });
    } catch (requestError) {
      setError(requestError.message || 'Could not add the book.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={submit}>
        <div className="modal-header"><div><p className="eyebrow">CATALOGUE</p><h2>Add a new book</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="upload-area"><Upload size={24} /><strong>{image ? image.name : 'Upload book cover'}</strong><span>PNG or JPG, up to 2 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></div>
        <div className="form-grid">
          <label>Title<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Enter book title" /></label>
          <label>ISBN<input required value={isbn} onChange={(event) => setIsbn(event.target.value)} placeholder="978-0000000000" /></label>
          <label>Total copies<input required type="number" min="1" value={totalCopies} onChange={(event) => setTotalCopies(event.target.value)} /></label>
          <label>Author<input required list="author-options" value={authorName} onChange={(event) => setAuthorName(event.target.value)} placeholder="Type or choose an author" /><datalist id="author-options">{authors.map((author) => <option key={author._id || author.name} value={author.name} />)}</datalist></label>
          <label>Genre<input required list="genre-options" value={genreName} onChange={(event) => setGenreName(event.target.value)} placeholder="Type or choose a genre" /><datalist id="genre-options">{genres.map((genre) => <option key={genre._id || genre.name} value={genre.name} />)}</datalist></label>
        </div>
        <label className="full-label">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A detailed description of the book..." /></label>
        <div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Adding...' : 'Add Book'}</button></div>
      </form>
    </div>
  );
}

function AuthorModal({ author, onClose, onSubmit }) {
  const [name, setName] = useState(author?.name || '');
  const [biography, setBiography] = useState(author?.biography || '');
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try { await onSubmit({ name, biography, image }); } catch (requestError) { setError(requestError.message || 'Could not save author.'); } finally { setSaving(false); }
  };
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">AUTHOR DIRECTORY</p><h2>{author ? 'Edit author' : 'Add author'}</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>{error && <div className="auth-error">{error}</div>}<div className="upload-area"><Upload size={24} /><strong>{image ? image.name : 'Upload author photo'}</strong><span>PNG or JPG, up to 2 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></div><div className="form-grid single"><label>Name<input required value={name} onChange={(event) => setName(event.target.value)} /></label></div><label className="full-label">Biography<textarea value={biography} onChange={(event) => setBiography(event.target.value)} /></label><div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save Author'}</button></div></form></div>;
}

function GenreModal({ genre, onClose, onSubmit }) {
  const [name, setName] = useState(genre?.name || '');
  const [description, setDescription] = useState(genre?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try { await onSubmit({ name, description }); } catch (requestError) { setError(requestError.message || 'Could not save genre.'); } finally { setSaving(false); }
  };
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">COLLECTION</p><h2>{genre ? 'Edit genre' : 'Add genre'}</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>{error && <div className="auth-error">{error}</div>}<div className="form-grid single"><label>Name<input required value={name} onChange={(event) => setName(event.target.value)} /></label></div><label className="full-label">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} /></label><div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save Genre'}</button></div></form></div>;
}

function UserModal({ onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try { await onSubmit({ name, email, password, role }); } catch (requestError) { setError(requestError.message || 'Could not create user.'); } finally { setSaving(false); }
  };
  return <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">MEMBERSHIP</p><h2>Add user</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>{error && <div className="auth-error">{error}</div>}<div className="form-grid"><label>Name<input required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Password<input required type="password" minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Role<select value={role} onChange={(event) => setRole(event.target.value)}><option value="member">Member</option><option value="librarian">Librarian</option></select></label></div><div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Creating...' : 'Create User'}</button></div></form></div>;
}

function EditBookModal({ book, authors, genres, onClose, onSubmit }) {
  const [title, setTitle] = useState(book.title || '');
  const [isbn, setIsbn] = useState(book.isbn || '');
  const [authorName, setAuthorName] = useState(typeof book.author === 'object' ? book.author?.name : book.author || '');
  const [genreName, setGenreName] = useState(typeof book.genre === 'object' ? book.genre?.name : book.genre || '');
  const [description, setDescription] = useState(book.description || '');
  const [totalCopies, setTotalCopies] = useState(String(book.totalCopies || 5));
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ _id: book._id || book.id, title, isbn, authorName, genreName, description, totalCopies: Number(totalCopies), image });
    } catch (requestError) {
      setError(requestError.message || 'Could not update the book.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal" onSubmit={submit}>
        <div className="modal-header"><div><p className="eyebrow">CATALOGUE</p><h2>Edit book</h2></div><button type="button" onClick={onClose}><X size={20} /></button></div>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="upload-area"><Upload size={24} /><strong>{image ? image.name : 'Replace book cover'}</strong><span>PNG or JPG, up to 2 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} /></div>
        <div className="form-grid">
          <label>Title<input required value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label>ISBN<input required value={isbn} onChange={(event) => setIsbn(event.target.value)} /></label>
          <label>Total copies<input required type="number" min={Math.max(1, book.borrowedCopies || 0)} value={totalCopies} onChange={(event) => setTotalCopies(event.target.value)} /></label>
          <label>Author<input required list="edit-author-options" value={authorName} onChange={(event) => setAuthorName(event.target.value)} /><datalist id="edit-author-options">{authors.map((author) => <option key={author._id || author.name} value={author.name} />)}</datalist></label>
          <label>Genre<input required list="edit-genre-options" value={genreName} onChange={(event) => setGenreName(event.target.value)} /><datalist id="edit-genre-options">{genres.map((genre) => <option key={genre._id || genre.name} value={genre.name} />)}</datalist></label>
        </div>
        <label className="full-label">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} /></label>
        <div className="modal-actions"><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button></div>
      </form>
    </div>
  );
}

function SettingsPage({ currentUser, onSave }) {
  const [name, setName] = useState(currentUser.name);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await onSave({ name, ...(newPassword ? { currentPassword, newPassword } : {}) });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Your account settings have been saved.');
    } catch (requestError) {
      setError(requestError.message || 'Could not save your settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="main-content">
      <header className="page-header"><div><p className="eyebrow">ACCOUNT</p><h1>Settings</h1></div></header>
      <form className="settings-card" onSubmit={submit}>
        <h2>Profile and security</h2>
        <p>Update your display name or change your account password.</p>
        {error && <div className="auth-error" role="alert">{error}</div>}
        {message && <div className="auth-success" role="status">{message}</div>}
        <label>Full name<input required minLength={2} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Email address<input value={currentUser.email} disabled /></label>
        <div className="settings-password-grid">
          <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
          <label>New password<input type="password" autoComplete="new-password" minLength={6} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Leave blank to keep current" /></label>
        </div>
        <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</button>
      </form>
    </main>
  );
}

function ProfileModal({ user, onClose }) {
  const initials = user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><article className="profile-modal"><button className="detail-close" onClick={onClose} aria-label="Close profile"><X size={20} /></button><div className="avatar profile-large-avatar">{initials}</div><p className="eyebrow">ACCOUNT PROFILE</p><h2>{user.name}</h2><p>{user.email}</p><span className="role-pill">{user.role === 'librarian' ? 'Librarian' : 'Member'}</span><button className="primary-button" onClick={onClose}>Close</button></article></div>;
}

function AuthorProfileModal({ author, onClose }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><article className="profile-modal author-profile-modal"><button className="detail-close" onClick={onClose} aria-label="Close author profile"><X size={20} /></button>{author.photoUrl ? <img className="author-profile-image" src={author.photoUrl} alt={author.name} /> : <div className="avatar profile-large-avatar">{author.name.slice(0, 1)}</div>}<p className="eyebrow">AUTHOR PROFILE</p><h2>{author.name}</h2><p>{author.biography || 'No biography has been added yet.'}</p><button className="primary-button" onClick={onClose}>Close</button></article></div>;
}

function BookDetailModal({ book, role, activeBorrowals, onClose, onBorrow }) {
  const author = typeof book.author === 'object' ? book.author?.name : book.author;
  const genre = typeof book.genre === 'object' ? book.genre?.name : book.genre;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <article className="book-detail-modal">
        <button type="button" className="detail-close" onClick={onClose}><X size={20} /></button>
        <div className="detail-cover">{book.coverUrl ? <img src={book.coverUrl} alt={book.title} /> : <div className="detail-cover-placeholder">No cover</div>}</div>
        <div className="detail-info">
          <p className="eyebrow">{genre || 'LIBRARY COLLECTION'}</p>
          <h2>{book.title}</h2>
          <p className="detail-author">by {author || 'Unknown author'}</p>
          <span className={`availability-detail ${(book.availableCopies ?? (book.available ? 1 : 0)) > 0 ? 'available' : 'borrowed'}`}>
            {(book.availableCopies ?? (book.available ? 1 : 0)) > 0
              ? `${book.availableCopies ?? 1} of ${book.totalCopies || 1} copies available`
              : 'All copies borrowed'}
          </span>
          <h3>Description</h3>
          <p className="detail-description">{book.description || 'No description has been added for this book yet.'}</p>
          {book.isbn && <p className="detail-isbn"><strong>ISBN</strong> {book.isbn}</p>}
          {role === 'member' && <button className="primary-button detail-action" disabled={(book.availableCopies ?? (book.available ? 1 : 0)) <= 0 || activeBorrowals >= 4} onClick={() => onBorrow(book)}>{activeBorrowals >= 4 ? 'Active borrow limit reached' : (book.availableCopies ?? (book.available ? 1 : 0)) > 0 ? 'Borrow this book' : 'Currently unavailable'}</button>}
        </div>
      </article>
    </div>
  );
}
