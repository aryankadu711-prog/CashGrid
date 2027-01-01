// The same width as Tailwind's max-sm: classes, for code that can't use CSS, such as the charts.
export const isPhone = () => window.matchMedia?.('(width < 40rem)').matches ?? false;
