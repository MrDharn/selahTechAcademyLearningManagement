import { useTheme } from '../context/ThemeContext';

export function ThemeToggleButton() {
  const { currentTheme, toggleTheme } = useTheme();
  const isDark = currentTheme === 'dark';
  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} title={isDark ? 'Light theme' : 'Dark theme'}>
      <span className="theme-toggle__icon" aria-hidden="true">
        {isDark ? '☀️' : '🌙'}
      </span>
    </button>
  );
}
