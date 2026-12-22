import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, ChevronDown, CircleAlert, LayoutGrid, List, Search, X } from 'lucide-react';
import { api } from '../services/api.js';
import BookCover from './BookCover.jsx';
import Dialog from './Dialog.jsx';
import { BorrowingGuide } from './SiteLayout.jsx';

export function BookSearch({ search, onSearch, onSubmit, placeholder = 'Search by title or author' }) {
  return <form role="search" className="book-search" onSubmit={event => {
    event.preventDefault();
    onSubmit?.();
  }}>
    <Search aria-hidden="true" />
    <input type="search" value={search} onChange={event => onSearch(event.target.value)}
      aria-label={placeholder} placeholder={placeholder} />
    {search && <button type="button" className="icon-button" aria-label="Clear search" onClick={() => onSearch('')}><X /></button>}
    {onSubmit && <button type="submit" className="search-submit" aria-label="Search books"><ArrowRight /></button>}
  </form>;
}

function GuideCard({ account }) {
  const [open, setOpen] = useState(false);
  return <aside className="guide-card">
    <h3>Borrowing<br />guide</h3>
    <button className="inline-action" onClick={() => setOpen(true)}>How it works <ArrowRight /></button>
    {open && <BorrowingGuide account={account} onClose={() => setOpen(false)} />}
  </aside>;
}

function Availability({ book, borrowed }) {
  if (borrowed) return <span className="availability borrowed"><BookOpen />On your shelf</span>;
  return book.available_copies
    ? <span className="availability"><Check />{book.available_copies} available</span>
    : <span className="availability unavailable">Checked out</span>;
}

function BookDetails({ book, account, borrowed, onBorrow, onClose, pending, error }) {
  const available = book.available_copies > 0;
  return <Dialog className="book-dialog" title="Book details" onClose={onClose} pending={pending}>
    <div className="detail-layout">
      <BookCover book={book} />
      <div className="detail-copy">
        <p className="genre">{book.category}</p>
        <h3>{book.title}</h3>
        <p className="byline">by {book.author}</p>
        <Availability book={book} borrowed={borrowed} />
        {book.description && <p className="description">{book.description}</p>}
        {book.isbn && <p className="isbn">ISBN {book.isbn}</p>}
        {error && <p role="alert" className="feedback error">{error}</p>}
        {!account && available && <Link className="button" to="/login">Log in to borrow <ArrowRight /></Link>}
        {account?.role === 'admin' && <Link className="button" to="/admin">Manage books <ArrowRight /></Link>}
        {borrowed && <Link className="button" to="/member?view=loans" onClick={onClose}>View my loans <ArrowRight /></Link>}
        {account?.role === 'member' && !borrowed && available && (
          <button className="button" onClick={onBorrow} disabled={pending}><BookOpen />{pending ? 'Borrowing…' : 'Borrow book'}</button>
        )}
      </div>
    </div>
  </Dialog>;
}

export default function Catalogue({ account, library, hero = false, member = false }) {
  const { books, loans, loading, pending, error, mutate, retry, clearError } = library;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [layout, setLayout] = useState('grid');
  const [selectedBook, setSelectedBook] = useState(null);
  const [notice, setNotice] = useState('');
  const results = useRef(null);
  const categories = [...new Set(books.map(book => book.category))].sort();
  const query = search.trim().toLowerCase();
  const matches = books.filter(book => (
    (!category || book.category === category)
    && (!availableOnly || book.available_copies > 0)
    && [book.title, book.author].some(value => value.toLowerCase().includes(query))
  ));
  const activeBookIds = new Set(loans.filter(loan => !loan.returned_on).map(loan => loan.book));
  const single = books.length === 1 && matches.length === 1 && layout === 'grid';
  const Heading = member || hero ? 'h2' : 'h1';

  function reset() {
    setSearch('');
    setCategory('');
    setAvailableOnly(false);
  }

  function showResults() {
    results.current.focus({ preventScroll: true });
    results.current.scrollIntoView({ block: 'start' });
  }

  async function borrow() {
    setNotice('');
    const response = await mutate(() => api.post('borrowings/borrow/', { book: selectedBook.id }));
    if (response) {
      setNotice(`Borrowed ${selectedBook.title}. Due ${response.data.due_on}.`);
      setSelectedBook(null);
    }
  }

  return <>
    {hero && <section className="hero">
      <div className="hero-copy">
        <h1>Find your next<br /><em>great read.</em></h1>
        <BookSearch search={search} onSearch={setSearch} onSubmit={showResults} />
        {!account && <p className="join-line">New to Common Shelf? <Link to="/register">Create an account</Link></p>}
      </div>
    </section>}

    <section className={`catalogue ${hero ? 'home-shelf' : ''}`} aria-labelledby="catalogue-title">
      <div className="shelf-heading">
        <Heading id="catalogue-title" ref={results} tabIndex="-1">
          {member ? 'Available books' : 'Library catalogue'}
        </Heading>
        <div className="filters">
          {!member && <label className="check-label">
            <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} />
            Available only
          </label>}
          <label className="category-select">
            <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map(item => <option key={item}>{item}</option>)}
            </select>
            <ChevronDown />
          </label>
          <div role="group" className="view-switch" aria-label="Catalogue layout">
            <button aria-label="Grid view" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}><LayoutGrid /></button>
            <button aria-label="List view" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}><List /></button>
          </div>
        </div>
      </div>
      {!hero && <BookSearch search={search} onSearch={setSearch} />}
      {notice && <p className="feedback success" role="status">{notice}</p>}
      {loading ? <p className="loading" role="status">Loading books…</p>
        : error && !selectedBook ? <div className="feedback error" role="alert">
          <CircleAlert />{error}<button className="inline-action" onClick={retry}>Retry</button>
        </div>
        : matches.length === 0 ? (
          <div className="empty-state" role="status">
            <BookOpen />
            <h3>{books.length ? 'No matching books' : member ? 'No copies available right now' : 'The shelves are empty'}</h3>
            {books.length > 0 && <button className="inline-action" onClick={reset}>Clear search and filters</button>}
            {books.length === 0 && account?.role === 'admin' && <Link className="inline-action" to="/admin">Add books in your dashboard <ArrowRight /></Link>}
          </div>
        ) : (
          <div className={`shelf ${layout} ${single ? 'single' : ''}`}>
            {matches.map(book => <article key={book.id} className="book-card">
              <BookCover book={book} />
              <div className="book-copy">
                <p className="genre">{book.category}</p>
                <h3>{book.title}</h3>
                <p className="byline">by {book.author}</p>
                <Availability book={book} borrowed={activeBookIds.has(book.id)} />
                <button className="inline-action book-action" aria-label={`View details for ${book.title}`}
                  onClick={() => { setSelectedBook(book); setNotice(''); }}>
                  View details <ArrowRight />
                </button>
              </div>
            </article>)}
            {single && !member && <GuideCard account={account} />}
          </div>
        )}
    </section>

    {selectedBook && <BookDetails book={selectedBook} account={account} pending={pending}
      borrowed={activeBookIds.has(selectedBook.id)} error={error}
      onBorrow={borrow} onClose={() => { setSelectedBook(null); clearError(); }} />}
  </>;
}
