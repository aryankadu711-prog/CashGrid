// Runs before the page is drawn, so a dark page never flashes white first.
// Uses the saved choice, or else what the computer or phone is set to.
const saved = localStorage.getItem('theme');
const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.dataset.theme = saved ?? (prefersDark ? 'dark' : 'light');
