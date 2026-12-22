import Catalogue from '../components/Catalogue.jsx';
import { useLibrary } from '../services/useLibrary.js';

export default function Home({ account, catalogueOnly = false }) {
  const library = useLibrary(account?.role === 'member' ? 'reader' : 'visitor');
  return <main className={catalogueOnly ? 'shell page' : 'shell home'}>
    <Catalogue account={account} library={library} hero={!catalogueOnly} />
  </main>;
}
