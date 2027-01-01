import { useState } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar.jsx';
import { Badges } from '../components/Badges.jsx';
import { Funds } from '../components/Funds.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageCard, PageTop } from '../components/Page.jsx';
import { PlanRow } from '../components/PlanRow.jsx';
import { ProBadge } from '../components/ProBadge.jsx';
import { SettingsForm } from '../components/SettingsForm.jsx';
import { StartAgain } from '../components/StartAgain.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api } from '../lib/api.js';

const monthAndYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

const row = 'flex w-full items-center justify-between gap-4 px-4 py-4 text-left font-medium -outline-offset-2 outline-link hover:bg-soft sm:px-6';

// The small drawings at the end of each row. Each is the path of a 24 by 24 drawing.
const icons = {
  next: 'M9 5l7 7-7 7',
  open: 'M5 9l7 7 7-7',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  leave: 'M14 4H5v16h9M10 12h10M16 8l4 4-4 4',
};

function Icon({ name, className = '' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-5 shrink-0 text-muted ${className}`} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

// A row that opens to show more. <details> does this without any JavaScript.
function Setting({ title, children }) {
  return (
    <details className="group">
      <summary className={`${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        {title} <Icon name="open" className="group-open:rotate-180" />
      </summary>
      <div className="px-4 pt-2 pb-6 sm:px-6">{children}</div>
    </details>
  );
}

// A title above a card of rows.
function Group({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="mx-auto mb-3 max-w-6xl px-4 font-medium sm:px-8">{title}</h2>
      <PageCard className="divide-y divide-line overflow-hidden">{children}</PageCard>
    </section>
  );
}

export function Account() {
  usePageTitle('Account');
  const { user, logOut, updateUser } = useAuth();
  const { status, data, refresh, reload } = useApi('/account');
  const holdings = useApi('/holdings');
  useOrderUpdates(refresh);
  useOrderUpdates(holdings.refresh);
  const [error, setError] = useState('');

  async function saveName(form) {
    const answer = await api('/account', { method: 'PATCH', body: form });
    updateUser(answer.user);
  }

  const savePassword = (form) => api('/account/password', { method: 'POST', body: form });

  async function handleLogOut() {
    setError('');
    try {
      await logOut();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageTop>
        <div className="flex items-center gap-4 sm:gap-6">
          <Avatar name={user.name} className="size-16 text-2xl sm:size-24 sm:text-4xl" />
          <div className="min-w-0">
            <h1 className="text-4xl wrap-anywhere sm:text-6xl">{user.name}</h1>
            {user.isPro && <ProBadge className="mt-2" />}
            <p className="mt-1 text-muted wrap-anywhere">{user.email}</p>
            {status === 'ready' && (
              <p className="text-sm text-muted">
                {data.memberId}, member since {monthAndYear.format(new Date(data.memberSince))}
              </p>
            )}
          </div>
        </div>
      </PageTop>

      <PageCard className="mb-4">
        <PlanRow />
      </PageCard>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 sm:px-8 lg:grid-cols-2">
        <Funds cashPaise={user.cashPaise} account={holdings} />
        {status === 'ready' ? (
          <Badges badges={data.badges} />
        ) : (
          <div className="rounded-2xl border border-line bg-card">
            <LoadStatus status={status} what="badges" onRetry={reload} />
          </div>
        )}
      </div>

      <Group title="Your trading">
        <Link to="/portfolio" className={row}>Portfolio <Icon name="next" /></Link>
        <Link to="/analytics" className={row}>Profit and loss <Icon name="next" /></Link>
        <Link to="/orders" className={row}>Orders <Icon name="next" /></Link>
        {/* A normal link, because the browser downloads this file by itself. */}
        <a href="/api/account/tradebook" download className={row}>
          <span>
            All your trades in Excel
            <span className="block text-sm font-normal text-muted">Download a summary and every order you placed</span>
          </span>
          <Icon name="download" />
        </a>
      </Group>

      <Group title="Settings">
        <Setting title="Change your name">
          <SettingsForm
            fields={[{ name: 'name', label: 'Name', type: 'text', autoComplete: 'name', defaultValue: user.name }]}
            submitLabel="Save name"
            doneMessage="Saved."
            onSave={saveName}
          />
        </Setting>
        <Setting title="Change your password">
          <SettingsForm
            fields={[
              { name: 'currentPassword', label: 'Current password', type: 'password', autoComplete: 'current-password' },
              { name: 'newPassword', label: 'New password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters' },
            ]}
            submitLabel="Save password"
            doneMessage="Saved. Your other devices are logged out."
            onSave={savePassword}
          />
        </Setting>
        <Setting title="Start again with fresh cash">
          <StartAgain
            onDone={() => {
              refresh();
              holdings.refresh();
            }}
          />
        </Setting>
        <Link to="/support" className={row}>Support <Icon name="next" /></Link>
        <button type="button" onClick={handleLogOut} className={row}>
          Log out of CashGrid <Icon name="leave" />
        </button>
      </Group>
      {error && <p role="alert" className="mt-4 text-center text-down">{error}</p>}
    </>
  );
}
