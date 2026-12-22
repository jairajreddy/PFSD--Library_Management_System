import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { errorMessage } from '../services/api.js';
import readingRoom from '../assets/reading-room.webp';

function PasswordField({ confirm = false, registration }) {
  const [visible, setVisible] = useState(false);
  const label = confirm ? 'Confirm password' : 'Password';
  const name = confirm ? 'confirmPassword' : 'password';

  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className="input-wrap">
      <LockKeyhole />
      <input id={name} name={name} type={visible ? 'text' : 'password'} required maxLength={128}
        minLength={registration ? 8 : undefined} autoComplete={registration ? 'new-password' : 'current-password'}
        placeholder={confirm ? 'Repeat your password' : registration ? 'At least 8 characters' : 'Enter your password'} />
      <button type="button" className="icon-button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</button>
    </div>
  </div>;
}

export default function AccountForm({ title, role = 'member', registration = false, onSubmit }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const admin = role === 'admin';

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = form.get('username').trim();
    if (!username || !form.get('password').trim()) {
      setError('Enter a username and password.');
      return;
    }
    if (registration && form.get('password') !== form.get('confirmPassword')) {
      setError('The passwords must match.');
      return;
    }
    const details = { username, password: form.get('password') };
    if (registration) details.email = form.get('email').trim();
    setError('');
    setPending(true);
    try {
      await onSubmit(details);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setPending(false);
    }
  }

  return <main className="auth-page shell">
    <div className="auth-sheet">
      <img className="room-art" alt="" src={readingRoom} />
      <section className="auth-content">
        {admin && <ShieldCheck className="staff-mark" />}
        <h1>{title}</h1>
        <p>{admin ? 'Sign in to manage books, members and returns.'
          : registration ? 'Join Common Shelf to start borrowing books.'
          : 'Sign in to borrow books and check your due dates.'}</p>
        <form onSubmit={submit}>
          <label className="field">Username
            <span className="input-wrap"><UserRound /><input name="username" autoComplete="username" maxLength={150}
              placeholder={registration ? 'Choose a username' : 'Enter your username'} required /></span>
          </label>
          {registration && <label className="field">Email
            <span className="input-wrap"><Mail /><input name="email" type="email" autoComplete="email"
              placeholder="you@example.com" required /></span>
          </label>}
          <PasswordField registration={registration} />
          {registration && <PasswordField registration confirm />}
          {error && <p className="feedback error" role="alert">{error}</p>}
          <button className="button" type="submit" disabled={pending}>
            {pending ? 'Please wait…' : registration ? 'Create account' : 'Log in'} <ArrowRight />
          </button>
        </form>
        <p className="auth-switch">
          {admin ? <>Looking to borrow? <Link to="/login">Member login</Link></>
            : registration ? <>Already a member? <Link to="/login">Log in</Link></>
            : <>New to Common Shelf? <Link to="/register">Create an account</Link></>}
        </p>
      </section>
    </div>
  </main>;
}
