import AccountForm from '../components/AccountForm.jsx';

export default function AdminLogin({ onSignIn }) {
  return <AccountForm title="Administrator login" role="admin" onSubmit={onSignIn} />;
}
