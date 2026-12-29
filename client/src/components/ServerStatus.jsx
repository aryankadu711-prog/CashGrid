import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function ServerStatus() {
  // status is 'loading', 'ok' or 'error', and the screen always matches it.
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  // The empty list at the end means: run this once, when the component appears.
  useEffect(() => {
    api('/health')
      .then((data) => {
        setMessage(data.message);
        setStatus('ok');
      })
      .catch(() => setStatus('error'));
  }, []);

  const dot = {
    loading: 'bg-slate-400',
    ok: 'bg-emerald-600',
    error: 'bg-red-600',
  }[status];

  return (
    <p role="status" className="flex items-center gap-3 text-slate-700">
      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dot}`} />
      {status === 'loading' && 'Contacting the server…'}
      {status === 'ok' && message}
      {status === 'error' && 'Could not reach the server. Is it running?'}
    </p>
  );
}
