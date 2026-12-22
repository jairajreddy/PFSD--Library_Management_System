import { Link } from 'react-router-dom';
import { Check, LibraryBig } from 'lucide-react';

export function activeStats(loans) {
  const active = loans.filter(loan => !loan.returned_on);
  return {
    borrowed: active.length,
    overdue: active.filter(loan => loan.status === 'overdue').length,
    fines: active.reduce((sum, loan) => sum + loan.fine, 0),
  };
}

export function Stats({ items }) {
  return <dl className="stats">
    {items.map(([label, value, Icon, color]) => <div key={label} className={color}>
      <dt><Icon />{label}</dt><dd>{value}</dd>
    </div>)}
  </dl>;
}

export function ViewLinks({ items, view }) {
  return <nav className="view-links" aria-label="Dashboard">
    {items.map(([id, title, Icon]) => <Link key={id} to={'?view=' + id}
      aria-current={view === id ? 'page' : undefined}><Icon />{title}</Link>)}
  </nav>;
}

export function LoanTable({ loans, onReturn, pending }) {
  if (!loans.length) return <div className="empty-state"><LibraryBig /><h3>No borrowing records</h3></div>;
  return <div className="table-wrap"><table>
    <thead><tr>
      <th scope="col">Book</th>
      {onReturn && <th scope="col">Member</th>}
      <th scope="col">Borrowed</th>
      <th scope="col">Due</th>
      <th scope="col">Status</th>
      <th scope="col">Fine</th>
      {onReturn && <th scope="col">Action</th>}
    </tr></thead>
    <tbody>{loans.map(loan => <tr key={loan.id}>
      <td data-label="Book"><strong>{loan.title}</strong></td>
      {onReturn && <td data-label="Member">{loan.member}</td>}
      <td data-label="Borrowed">{loan.borrowed_on}</td>
      <td data-label="Due">{loan.due_on}</td>
      <td data-label="Status">
        <span className={'status ' + loan.status}>
          {loan.returned_on ? 'Returned ' + loan.returned_on : loan.status === 'overdue' ? 'Overdue' : 'Borrowed'}
        </span>
      </td>
      <td data-label="Fine">₹{loan.fine}</td>
      {onReturn && <td data-label="Action">{!loan.returned_on &&
        <button className="button small" disabled={pending} onClick={() => onReturn(loan)}>
          <Check />Confirm return
        </button>}
      </td>}
    </tr>)}</tbody>
  </table></div>;
}
