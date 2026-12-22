import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookCheck, BookOpen, Clock3, IndianRupee, LibraryBig, Pencil, Plus, Trash2, UsersRound,
} from 'lucide-react';
import { activeStats, LoanTable, Stats, ViewLinks } from '../components/DashboardParts.jsx';
import BookCover from '../components/BookCover.jsx';
import BookEditor from '../components/BookEditor.jsx';
import { BookSearch } from '../components/Catalogue.jsx';
import Dialog from '../components/Dialog.jsx';
import { api } from '../services/api.js';
import { useLibrary } from '../services/useLibrary.js';

const views = [
  ['books', 'Books', LibraryBig],
  ['loans', 'Borrowings', BookOpen],
  ['members', 'Members', UsersRound],
];

function Inventory({ books, pending, onEdit, onToggle, onRemove }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const matches = books.filter(book => [book.title, book.author, book.isbn].some(value => value.toLowerCase().includes(query)));

  return <section>
    <div className="shelf-heading">
      <h2>Manage books</h2>
      <BookSearch search={search} onSearch={setSearch} placeholder="Search by title, author or ISBN" />
    </div>
    {!matches.length ? <div className="empty-state">
      <LibraryBig /><h3>{books.length ? 'No matching books' : 'Add your first book to the catalogue'}</h3>
    </div> : <div className="table-wrap"><table>
      <thead><tr>
        <th scope="col">Book</th><th scope="col">Category</th><th scope="col">Available / total</th>
        <th scope="col">Status</th><th scope="col">Actions</th>
      </tr></thead>
      <tbody>{matches.map(book => <tr key={book.id}>
        <td data-label="Book">
          <div className="flex items-center gap-3">
            <BookCover book={book} compact />
            <div><strong>{book.title}</strong><p className="muted">{book.author}</p></div>
          </div>
        </td>
        <td data-label="Category">{book.category}</td>
        <td data-label="Available / total">{book.available_copies} / {book.total_copies}</td>
        <td data-label="Status"><span className={book.is_active ? 'status' : 'status inactive'}>
          {book.is_active ? 'Active' : 'Inactive'}
        </span></td>
        <td data-label="Actions">
          <div className="table-actions">
            <button className="button small outline" disabled={pending} onClick={() => onEdit(book)}><Pencil />Edit</button>
            <button className="button small outline" disabled={pending} onClick={() => onToggle(book)}>
              {book.is_active ? 'Mark inactive' : 'Activate'}
            </button>
            <button className="icon-button danger" aria-label={'Delete ' + book.title}
              title={book.available_copies < book.total_copies ? 'Return all copies before deleting' : 'Delete book'}
              disabled={pending || book.available_copies < book.total_copies} onClick={() => onRemove(book)}><Trash2 /></button>
          </div>
        </td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

function Borrowings({ loans, pending, onReturn }) {
  const [filter, setFilter] = useState('all');
  const shown = loans.filter(loan => {
    if (filter === 'active') return !loan.returned_on;
    return filter === 'all' || filter === loan.status;
  });

  return <section>
    <div className="shelf-heading">
      <h2>Manage borrowings</h2>
      <select aria-label="Filter loans" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">All loans</option><option value="active">Currently borrowed</option>
        <option value="overdue">Overdue</option><option value="returned">Returned</option>
      </select>
    </div>
    <LoanTable loans={shown} onReturn={onReturn} pending={pending} />
  </section>;
}

function Members({ members }) {
  return <section>
    <h2>Registered members</h2>
    {members.length ? <div className="table-wrap"><table>
      <thead><tr><th scope="col">Username</th><th scope="col">Email</th></tr></thead>
      <tbody>{members.map(member => <tr key={member.id}>
        <td data-label="Username"><strong>{member.username}</strong></td>
        <td data-label="Email">{member.email}</td>
      </tr>)}</tbody>
    </table></div> : <p className="empty-state">No members have registered.</p>}
  </section>;
}

export default function AdminDashboard() {
  const { books, loans, members, loading, pending, error, mutate, clearError, retry } = useLibrary('admin');
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [notice, setNotice] = useState('');
  const [params] = useSearchParams();
  const view = views.find(([id]) => id === params.get('view'))?.[0] ?? 'books';
  const stats = activeStats(loans);

  function editBook(book) {
    clearError();
    setNotice('');
    setEditing(book);
  }

  async function saveBook(data) {
    const response = await mutate(() => editing.id ? api.put(`books/${editing.id}/`, data) : api.post('books/', data));
    if (response) {
      setNotice(response.data.title + ' saved.');
      setEditing(null);
    }
  }

  async function deleteBook() {
    const response = await mutate(() => api.delete(`books/${removing.id}/`));
    if (response) {
      setNotice(response.status === 204 ? removing.title + ' deleted.' : removing.title + ' marked inactive to retain borrowing history.');
      setRemoving(null);
    }
  }

  async function toggleBook(book) {
    setNotice('');
    const response = await mutate(() => api.patch(`books/${book.id}/`, { is_active: !book.is_active }));
    if (response) setNotice(`${book.title} is now ${response.data.is_active ? 'active' : 'inactive'}.`);
  }

  async function confirmReturn(loan) {
    setNotice('');
    const response = await mutate(() => api.post(`borrowings/${loan.id}/return/`));
    if (response) setNotice(`Return confirmed for ${loan.title}. Final fine ₹${response.data.fine}.`);
  }

  function closeDialog() {
    setEditing(null);
    setRemoving(null);
    clearError();
  }

  return <main className="shell page dashboard">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1>Library administration</h1>
      {view === 'books' && <button className="button" disabled={pending || loading} onClick={() => editBook({})}>
        <Plus />Add book
      </button>}
    </div>
    {loading ? <p role="status" className="loading">Loading the library…</p> : <>
      <Stats items={[
        ['Total titles', books.length, LibraryBig, 'blue'],
        ['Available titles', books.filter(book => book.is_active && book.available_copies > 0).length, BookCheck, 'sage'],
        ['Members', members.length, UsersRound, 'lavender'],
        ['Active loans', stats.borrowed, BookOpen, 'blue'],
        ['Overdue books', stats.overdue, Clock3, 'apricot'],
        ['Outstanding fines', '₹' + stats.fines, IndianRupee, 'sand'],
      ]} />
      <ViewLinks items={views} view={view} />
      {error && !editing && !removing && <p className="feedback error" role="alert">{error}
        <button className="inline-action" onClick={retry}>Retry</button>
      </p>}
      {notice && <p role="status" className="feedback success">{notice}</p>}
      {view === 'books' && <Inventory books={books} pending={pending} onEdit={editBook}
        onToggle={toggleBook} onRemove={book => { clearError(); setNotice(''); setRemoving(book); }} />}
      {view === 'loans' && <Borrowings loans={loans} pending={pending} onReturn={confirmReturn} />}
      {view === 'members' && <Members members={members} />}
    </>}
    {editing && <BookEditor book={editing} onSave={saveBook} onClose={closeDialog} pending={pending} error={error} />}
    {removing && <Dialog title="Remove book?" onClose={closeDialog} pending={pending}>
      <p>Remove <strong>{removing.title}</strong> from the catalogue? Books with a borrowing history will be marked inactive. Other books will be permanently deleted.</p>
      {error && <p role="alert" className="feedback error">{error}</p>}
      <div className="dialog-actions">
        <button className="button outline" disabled={pending} onClick={closeDialog}>Cancel</button>
        <button className="button destructive" disabled={pending} onClick={deleteBook}>Remove book</button>
      </div>
    </Dialog>}
  </main>;
}
