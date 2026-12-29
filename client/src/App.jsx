import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { MemberLayout } from './components/MemberLayout.jsx';
import { MembersOnly, VisitorsOnly } from './components/RouteGuards.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Holdings } from './pages/Holdings.jsx';
import { Home } from './pages/Home.jsx';
import { LogIn } from './pages/LogIn.jsx';
import { NotFound } from './pages/NotFound.jsx';
import { Orders } from './pages/Orders.jsx';
import { SignUp } from './pages/SignUp.jsx';

// The chart library is large, so the browser only downloads it when this page opens.
const StockDetails = lazy(() =>
  import('./pages/StockDetails.jsx').then((file) => ({ default: file.StockDetails })),
);

// Which URL shows which page.
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route element={<VisitorsOnly />}>
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<LogIn />} />
      </Route>

      <Route element={<MembersOnly />}>
        <Route element={<MemberLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/stocks/:symbol"
            element={
              <Suspense fallback={<p role="status" className="text-slate-600">Loading stock…</p>}>
                <StockDetails />
              </Suspense>
            }
          />
          <Route path="/holdings" element={<Holdings />} />
          <Route path="/orders" element={<Orders />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
