import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { MemberLayout } from './components/MemberLayout.jsx';
import { PublicLayout } from './components/PublicLayout.jsx';
import { MembersOnly, VisitorsOnly } from './components/RouteGuards.jsx';
import { About } from './pages/About.jsx';
import { Account } from './pages/Account.jsx';
import { Alerts } from './pages/Alerts.jsx';
import { Analytics } from './pages/Analytics.jsx';
import { Compare } from './pages/Compare.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Home } from './pages/Home.jsx';
import { LogIn } from './pages/LogIn.jsx';
import { Markets } from './pages/Markets.jsx';
import { NotFound } from './pages/NotFound.jsx';
import { Orders } from './pages/Orders.jsx';
import { Portfolio } from './pages/Portfolio.jsx';
import { PracticeCheckout } from './pages/PracticeCheckout.jsx';
import { Pro } from './pages/Pro.jsx';
import { Pricing } from './pages/Pricing.jsx';
import { SignUp } from './pages/SignUp.jsx';
import { Support } from './pages/Support.jsx';

// The chart library is large, so the browser only downloads it when this page opens.
const StockDetails = lazy(() =>
  import('./pages/StockDetails.jsx').then((file) => ({ default: file.StockDetails })),
);

// Which URL shows which page.
export function App() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();

  // Start each new page at the top. The Back button ('POP') keeps its place.
  useEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigation]);

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/support" element={<Support />} />
        <Route element={<VisitorsOnly />}>
          <Route path="/signup" element={<SignUp />} />
          <Route path="/login" element={<LogIn />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<MembersOnly />}>
        <Route element={<MemberLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/compare" element={<Compare />} />
          <Route
            path="/stocks/:symbol"
            element={
              <Suspense fallback={<p role="status" className="text-muted">Loading stock…</p>}>
                <StockDetails />
              </Suspense>
            }
          />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/holdings" element={<Navigate to="/portfolio" replace />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/pro" element={<Pro />} />
          <Route path="/pro/checkout" element={<PracticeCheckout />} />
          <Route path="/account" element={<Account />} />
        </Route>
      </Route>
    </Routes>
  );
}
