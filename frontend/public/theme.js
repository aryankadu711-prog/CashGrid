// Runs before the page is drawn, so a dark page never flashes white first.
// CashGrid is dark unless this browser has saved another choice.
document.documentElement.dataset.theme = localStorage.getItem('theme') ?? 'dark';
