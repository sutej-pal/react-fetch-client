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
    if (t === 'light' || t === 'dark') {
      return t;
    }
    return 'dark';
  } catch {
    return 'dark';
  }
})();
document.documentElement.dataset.theme = initialTheme;

createRoot(rootEl).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>
);
