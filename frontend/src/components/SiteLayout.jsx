import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarDays, CircleHelp, LayoutDashboard, LogOut,
  Menu, ShieldCheck, UserRound, X,
} from 'lucide-react';
import Dialog from './Dialog.jsx';

function Brand() {
  return <Link className="brand" to="/" aria-label="Common Shelf home">
    <span className="book-mark" aria-hidden="true"><i /><i /><i /></span>
    Common Shelf
  </Link>;
}

export function BorrowingGuide({ account, onClose }) {
  return <Dialog title="How borrowing works" onClose={onClose} className="guide-dialog">
    <ol className="guide-steps">
      <li>
        <UserRound />
        <div><h3>Sign in as a member</h3><p>Create an account with your username and email, or sign in to your existing account.</p></div>
      </li>
      <li>
        <BookOpen />
        <div><h3>Choose a book</h3><p>Search for a title or author. Open an available book and select <strong>Borrow book</strong> to check out a copy.</p></div>
      </li>
      <li>
        <CalendarDays />
        <div><h3>Check your due date</h3><p>Find due dates and late fees under My loans. Return your copy at the library desk so an administrator can confirm the return.</p></div>
      </li>
    </ol>
    <Link className="button w-full" to={account ? '/catalogue' : '/register'} onClick={onClose}>
      {account ? 'Browse catalogue' : 'Create an account'} <ArrowRight />
    </Link>
  </Dialog>;
}

export default function SiteLayout({ account, checkingSession, signOut, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const { pathname } = useLocation();
  const dashboard = account?.role === 'admin' ? '/admin' : '/member';

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
    const title = document.querySelector('h1')?.innerText.replaceAll('\n', ' ');
    document.title = !title || pathname === '/' ? 'Common Shelf Library' : title + ' | Common Shelf';
  }, [pathname, checkingSession]);

  function guide() {
    setMenuOpen(false);
    setShowGuide(true);
  }

  return <>
    <a href="#main" className="skip-link">Skip to content</a>
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <button className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen} aria-controls="navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav id="navigation" aria-label="Main navigation" className={menuOpen ? 'nav-open' : ''}
          onKeyDown={event => { if (event.key === 'Escape') setMenuOpen(false); }}
          onClick={event => { if (event.target.closest('a')) setMenuOpen(false); }}>
          <div className="main-links">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/catalogue">Catalogue</NavLink>
            <button onClick={guide}>How it works</button>
          </div>
          {!checkingSession && <div className="account-links">
            {account ? <>
              <button className="text-link" onClick={signOut}><LogOut />Log out</button>
              <Link className="button" to={dashboard}><LayoutDashboard />Dashboard</Link>
            </> : <>
              <Link className="text-link" to="/admin/login"><ShieldCheck />Admin login</Link>
              <Link className="button" to="/login">Member login <ArrowRight /></Link>
            </>}
          </div>}
        </nav>
      </div>
    </header>
    <div id="main" tabIndex="-1">{children}</div>
    <footer className="site-footer">
      <div className="shell flex flex-wrap items-center justify-between gap-5">
        <Brand />
        <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <Link to="/catalogue">Catalogue</Link>
          <button className="text-link" onClick={guide}><CircleHelp />Borrowing guide</button>
          {account ? <Link to={dashboard}>Dashboard</Link> : <Link to="/register">Create an account</Link>}
        </div>
      </div>
    </footer>
    {showGuide && <BorrowingGuide account={account} onClose={() => setShowGuide(false)} />}
  </>;
}
