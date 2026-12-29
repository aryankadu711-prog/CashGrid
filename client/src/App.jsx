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
          <Route path="/holdings" element={<Holdings />} />
          <Route path="/orders" element={<Orders />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
