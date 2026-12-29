import { Link } from 'react-router';
import { TextPage } from '../components/TextPage.jsx';

export function NotFound() {
  return (
    <TextPage title="Page not found" intro="The address may be wrong, or the page may have moved.">
      <Link to="/" className="font-medium text-emerald-700 underline">
        Go to the home page
      </Link>
    </TextPage>
  );
}
