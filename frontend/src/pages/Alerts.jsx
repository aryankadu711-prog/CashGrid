import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { ProBadge } from '../components/ProBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrices } from '../context/PricesContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { describeAlert, describeReached } from '../lib/alerts.js';
import { api } from '../lib/api.js';
import { formatPaise } from '../lib/money.js';

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function Alerts() {
  usePageTitle('Alerts');
  const { user, sessionExpired } = useAuth();
  const { withLivePrice, reachedCount, clearNewAlerts } = usePrices();
  const { status, data, refresh, reload } = useApi('/alerts');
  const [deleting, setDeleting] = useState([]); // the ids being deleted
  const [error, setError] = useState('');

  // An alert that goes off while this page is open moves to the second list.
  useEffect(() => {
    if (reachedCount > 0) refresh();
  }, [reachedCount, refresh]);

  // The user is looking at them now, so they are not new next time.
  useEffect(() => {
    if (data?.reached.some((alert) => !alert.seen)) {
      api('/alerts/seen', { method: 'POST' }).then(clearNewAlerts, () => {}); // not worth an error message
    }
  }, [data, clearNewAlerts]);

  async function remove(id) {
    setDeleting((ids) => [...ids, id]);
    setError('');
    try {
      await api(`/alerts/${id}`, { method: 'DELETE' });
    } catch (err) {
      if (err.status === 401) return sessionExpired();
      setError(err.message);
    }
    await refresh();
    setDeleting((ids) => ids.filter((item) => item !== id));
  }

  const row = (alert, title, detail) => (
    <li key={alert.id} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          <Link to={`/stocks/${encodeURIComponent(alert.symbol)}?exchange=${alert.exchange}`} className="outline-link hover:underline">
            {title}
          </Link>
          {alert.reachedAt && !alert.seen && (
            <span className="ml-2 rounded-full bg-up-soft px-2 py-0.5 text-sm text-up">New</span>
          )}
        </p>
        <p className="text-sm text-muted tabular-nums">{detail}</p>
      </div>
      <button
        type="button"
        disabled={deleting.includes(alert.id)}
        onClick={() => remove(alert.id)}
        aria-label={`Delete: ${title}`}
        className="rounded-lg border border-line px-3.5 py-1.5 text-sm font-semibold hover:bg-soft disabled:opacity-50"
      >
        Delete
      </button>
    </li>
  );

  return (
    <>
      <PageTop>
        <h1 className="text-5xl sm:text-6xl">Alerts</h1>
      </PageTop>

      {!user.isPro && (
        <PageCard className="mb-4 p-4 sm:p-6">
          <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-serif text-3xl leading-tight">
            Never miss a price <ProBadge />
          </h2>
          <p className="mt-3 max-w-xl text-muted">
            Press the bell next to any stock, choose a price, and get a message the moment it gets there. Alerts you already have keep working.
          </p>
          <Link to="/pro" className="mt-5 inline-block rounded-lg bg-action px-5 py-3 font-semibold text-action-ink outline-offset-2 outline-link hover:opacity-90">
            Turn on price alerts
          </Link>
        </PageCard>
      )}

      <PageCard>
        <LoadStatus status={status} what="alerts" onRetry={reload} />
        {error && <p role="alert" className="mx-4 mt-4 rounded-lg bg-down-soft px-4 py-3 text-down sm:mx-6">{error}</p>}
        {status === 'ready' && (
          <>
            <section aria-labelledby="watching-heading" className="px-4 pt-5 sm:px-6">
              <h2 id="watching-heading" className="font-medium">Watching</h2>
              {data.watching.length === 0 ? (
                <p className="pt-2 pb-6 text-muted">
                  No alerts yet. Open a{' '}
                  <Link to="/dashboard" className="font-medium text-link underline">stock</Link>
                  {' '}and press the bell next to Buy.
                </p>
              ) : (
                <ul aria-labelledby="watching-heading">
                  {data.watching.map((alert) => {
                    const { pricePaise: now } = withLivePrice(alert);
                    return row(
                      alert,
                      `When ${describeAlert(alert)}`,
                      `On ${alert.exchange}. Now ${formatPaise(now)}, ${formatPaise(Math.abs(now - alert.pricePaise))} to go`,
                    );
                  })}
                </ul>
              )}
            </section>

            {data.reached.length > 0 && (
              <section aria-labelledby="reached-heading" className="border-t border-line px-4 pt-5 sm:px-6">
                <h2 id="reached-heading" className="font-medium">Went off</h2>
                <ul aria-labelledby="reached-heading">
                  {data.reached.map((alert) =>
                    row(
                      alert,
                      describeReached(alert),
                      `${dateTime.format(new Date(alert.reachedAt))}. You asked for ${formatPaise(alert.pricePaise)}`,
                    ),
                  )}
                </ul>
              </section>
            )}
          </>
        )}
      </PageCard>
    </>
  );
}
