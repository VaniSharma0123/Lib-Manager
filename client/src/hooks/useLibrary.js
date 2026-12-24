import { useEffect, useState } from 'react';
import { api } from '../utils/api';

export function useLibraryCollection(path) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api(path)
      .then(setData)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [path]);

  return { data, loading, error };
}
