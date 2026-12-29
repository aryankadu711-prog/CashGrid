import { Route, Routes } from 'react-router';
import { MembersOnly, VisitorsOnly } from './components/RouteGuards.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Home } from './pages/Home.jsx';
import { LogIn } from './pages/LogIn.jsx';
import { NotFound } from './pages/NotFound.jsx';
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
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
