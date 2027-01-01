import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { ChatProvider } from '../context/ChatContext.jsx';
import { PricesProvider } from '../context/PricesContext.jsx';
import { AlertsLink } from './AlertsLink.jsx';
import { Avatar } from './Avatar.jsx';
import { AskHarshadLink } from './AskHarshadLink.jsx';
import { Chat } from './Chat.jsx';
import { LiveStatus } from './LiveStatus.jsx';
import { Logo } from './Logo.jsx';
import { MainNav } from './MainNav.jsx';
import { Messages } from './Messages.jsx';
import { ProBadge } from './ProBadge.jsx';
import { SkipLink } from './SkipLink.jsx';
import { ThemeSwitch } from './ThemeSwitch.jsx';

// The way to the Pro page, in the sidebar. On phones it is on the Account page.
function ProLink() {
  return (
    <NavLink
      to="/pro"
      className="mt-1 hidden items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gold -outline-offset-2 outline-link hover:bg-soft aria-[current=page]:bg-picked lg:flex"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
        <path d="M12 3l2.6 5.6 6 .7-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.7z" />
      </svg>
      CashGrid Pro
    </NavLink>
  );
}

// The frame around every logged-in page. <Outlet /> is where the page appears.
export function MemberLayout() {
  const { user, logOut } = useAuth();
  const [error, setError] = useState('');

  async function handleLogOut() {
    setError('');
    try {
      await logOut();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PricesProvider>
      <ChatProvider>
        {/* On phones, pb-36 leaves room for the menu at the bottom and for Harshad above it.
            On computers, lg:pl-60 leaves room for the sidebar, which is lg:w-60 wide. */}
        <div className="min-h-screen pb-36 lg:pb-24 lg:pl-60">
          <SkipLink />
          <Messages />

          {/* One header with two shapes: a bar at the top on phones, a sidebar on computers. */}
          <header className="flex items-center gap-3 px-4 sm:gap-5 pt-5 sm:px-8 lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col lg:items-stretch lg:gap-0 lg:border-r lg:border-line lg:px-4 lg:py-7">
            <div className="lg:px-3">
              <Logo />
            </div>
            <MainNav />
            <AlertsLink />
            <AskHarshadLink />
            <ProLink />
            {/* An auto margin takes up the free space, so it pushes these to the bottom of the sidebar. */}
            <div className="flex items-center gap-3 sm:gap-4 lg:mt-auto lg:flex-wrap lg:justify-between lg:gap-y-5 lg:px-3">
              {/* Phones show only the circle. The name still tells screen readers what the link is. */}
              <NavLink
                to="/account"
                aria-label={`Account of ${user.name}`}
                className="order-last flex min-w-0 items-center gap-3 rounded-full outline-offset-2 outline-link lg:order-first lg:-mx-3 lg:w-[calc(100%+1.5rem)] lg:rounded-lg lg:px-3 lg:py-2.5 lg:hover:bg-soft lg:aria-[current=page]:bg-picked"
              >
                <Avatar name={user.name} className="size-9 text-sm" />
                <span className="hidden min-w-0 lg:block">
                  <span className="block truncate font-medium">{user.name}</span>
                  <span className="flex items-center gap-2 text-sm text-muted">
                    Account {user.isPro && <ProBadge />}
                  </span>
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogOut}
                className="hidden font-medium whitespace-nowrap text-muted lg:block outline-offset-4 outline-link hover:text-ink"
              >
                Log out
              </button>
              <ThemeSwitch />
            </div>
          </header>

          <main id="content">
            {error && (
              <p role="alert" className="mt-4 bg-down-soft px-4 py-3 text-center text-down">
                {error}
              </p>
            )}
            <Outlet />
          </main>

          <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-5 text-sm text-muted sm:px-8">
            <p>Prices are simulated and are not real market prices.</p>
            <LiveStatus />
          </footer>

          <Chat />
        </div>
      </ChatProvider>
    </PricesProvider>
  );
}
