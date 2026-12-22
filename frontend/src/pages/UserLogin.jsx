import AccountForm from '../components/AccountForm.jsx';

export default function UserLogin({ onSignIn }) {
  return <AccountForm title="Member login" onSubmit={onSignIn} />;
}
