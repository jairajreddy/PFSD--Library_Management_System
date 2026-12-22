import { useEffect, useState } from 'react';
import { api, errorMessage } from './api.js';

const sources = {
  admin: ['books/', 'borrowings/', 'users/'],
  member: ['books/', 'borrowings/my/'],
  visitor: ['catalog/'],
  reader: ['catalog/', 'borrowings/my/'],
};

async function load(source, signal) {
  const endpoints = sources[source];
  const [books, loans, members] = await Promise.all(endpoints.map(endpoint => api.get(endpoint, { signal })));
  return { books: books.data, loans: loans?.data ?? [], members: members?.data ?? [] };
}

export function useLibrary(source) {
  const [data, setData] = useState({ books: [], loans: [], members: [] });
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    load(source, controller.signal).then(setData)
      .catch(requestError => { if (!controller.signal.aborted) setError(errorMessage(requestError)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [source, revision]);

  async function mutate(request) {
    setPending(true);
    setError('');
    try {
      const result = await request();
      try {
        setData(await load(source));
      } catch {
        setError('The change was saved, but the dashboard could not refresh. Reload the page to see the latest data.');
      }
      return result;
    } catch (requestError) {
      setError(errorMessage(requestError));
      return null;
    } finally {
      setPending(false);
    }
  }

  function retry() {
    setRevision(value => value + 1);
  }

  return { ...data, loading, pending, error, mutate, retry, clearError: () => setError('') };
}
