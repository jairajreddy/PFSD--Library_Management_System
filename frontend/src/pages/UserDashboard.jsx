import { useSearchParams } from 'react-router-dom';
import { BookOpen, Clock3, History, IndianRupee, LibraryBig } from 'lucide-react';
import Catalogue from '../components/Catalogue.jsx';
import { activeStats, LoanTable, Stats, ViewLinks } from '../components/DashboardParts.jsx';
import { useLibrary } from '../services/useLibrary.js';

const views = [
  ['books', 'Catalogue', LibraryBig],
  ['loans', 'My loans', BookOpen],
  ['history', 'History', History],
];

export default function UserDashboard({ account }) {
  const library = useLibrary('member');
  const { books, loans, loading, error, retry } = library;
  const [params] = useSearchParams();
  const view = views.find(([id]) => id === params.get('view'))?.[0] ?? 'books';
  const stats = activeStats(loans);

  return <main className="shell page dashboard">
    <h1>Welcome, {account.username}</h1>
    {loading ? <p className="loading" role="status">Loading your library…</p> : <>
      <Stats items={[
        ['Available titles', books.length, LibraryBig, 'sage'],
        ['Currently borrowed', stats.borrowed, BookOpen, 'blue'],
        ['Overdue books', stats.overdue, Clock3, 'apricot'],
        ['Outstanding fines', '₹' + stats.fines, IndianRupee, 'sand'],
      ]} />
      <ViewLinks items={views} view={view} />
      {view === 'books' ? <Catalogue account={account} library={library} member /> : (
        <section>
          <h2>{view === 'loans' ? 'My borrowed books' : 'Borrowing history'}</h2>
          {error ? <p className="feedback error" role="alert">{error} <button onClick={retry}>Retry</button></p> :
            <LoanTable loans={view === 'loans' ? loans.filter(loan => !loan.returned_on) : loans} />}
        </section>
      )}
    </>}
  </main>;
}
