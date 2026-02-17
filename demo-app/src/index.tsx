import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ThemeProvider } from './ThemeContext';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

const initialTheme = (() => {
  try {
    const t = localStorage.getItem('demo-app-theme');
    return t === 'light' || t === 'dark' ? t : 'dark';
  } catch {
    return 'dark';
  }
})();
document.documentElement.setAttribute('data-theme', initialTheme);

createRoot(rootEl).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>
);
