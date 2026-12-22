import AccountForm from '../components/AccountForm.jsx';

export default function Register({ onRegister }) {
  return <AccountForm title="Create a member account" registration onSubmit={onRegister} />;
}
