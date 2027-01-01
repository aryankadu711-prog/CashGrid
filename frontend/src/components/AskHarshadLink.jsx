import { useHarshad } from '../context/ChatContext.jsx';
import { Harshad } from './Harshad.jsx';

// The way to Harshad in the sidebar. Phones have him in the corner.
export function AskHarshadLink() {
  const { openChat } = useHarshad();
  return (
    <button
      type="button"
      onClick={() => openChat()}
      className="mt-1 hidden items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-muted -outline-offset-2 outline-link hover:bg-soft hover:text-ink lg:flex"
    >
      <Harshad view="face" className="size-8 rounded-full bg-picked" />
      Ask Harshad
    </button>
  );
}
