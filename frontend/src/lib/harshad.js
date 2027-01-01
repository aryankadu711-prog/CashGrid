// What he already said, kept until the browser tab is closed or somebody logs in again.
export const greetedKey = 'harshad-said-hi';
export const tipsKey = 'harshad-tips';

// Call this after a login, so that he comes to say hi.
export function greetAgain() {
  sessionStorage.removeItem(greetedKey);
  sessionStorage.removeItem(tipsKey);
}

// What Harshad says by himself. Each page has one tip, and a question that shows more.
// To add a page, add a line here.
const tips = {
  '/dashboard': { text: 'Press any stock in the list to see its chart. I can also tell you how the market is doing.', ask: 'How is the market today?' },
  '/compare': { text: 'Pick a few stocks and see which one did best. Any words you don’t know? Ask me!', ask: 'Which stocks rose most today?' },
  '/markets': { text: 'These colours show which sectors are up and which are down today.', ask: 'Which stocks rose most today?' },
  '/portfolio': { text: 'All your trades fit in one Excel file. The download is on this page.', ask: 'What was my best trade?' },
  '/analytics': { text: 'Want the short version? I can sum up all your trading in a few lines.', ask: 'Sum up my trading' },
  '/orders': { text: 'A limit order waits for the price you want. Shall I explain how?', ask: 'What is a limit order?' },
  '/alerts': { text: 'Too busy to watch a price? An alert watches it for you.', ask: 'How do price alerts work?' },
  '/account': { text: 'You win badges while you trade. Can you get all of them?', ask: 'Sum up my trading' },
};

export function tipFor(path, symbol) {
  if (symbol) return { text: `I know what ${symbol} cost on any day. Just ask!`, ask: `How did ${symbol} do in the last year?` };
  return tips[path] ?? null;
}

// The short lines above his head in the corner. They take turns.
export const calls = ['Bolo, boss!', 'Got a doubt?', 'Let’s talk stocks!'];

// Questions to start a chat with, which fit the page that is open.
export function startQuestions(path, symbol) {
  if (symbol) return [`Tell me about ${symbol}`, `${symbol} price yesterday`, `How did ${symbol} do in the last year?`];
  if (path === '/markets' || path === '/compare') return ['Which stocks rose most today?', 'How is the market today?', 'What are NSE and BSE?'];
  if (path === '/orders') return ['What did I buy this month?', 'What is a limit order?', 'Sum up my trading'];
  if (path === '/portfolio' || path === '/analytics') return ['Sum up my trading', 'What was my best trade?', 'What do I own?'];
  return ['Sum up my trading', 'What was the price of TCS yesterday?', 'How do I use this website?'];
}

// How long his mouth moves for a text, in milliseconds: about as long as reading it takes.
export const talkTime = (text) => Math.min(9_000, Math.max(2_000, text.length * 45));
