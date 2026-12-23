import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { prefersReducedMotion } from './lib/env';
// Fonts served from the site itself (no Google Fonts request, nothing render-blocking from another
// server): Latin only, just the weights the type system uses (see --fw-* in styles.css).
import '@fontsource/baloo-2/latin-600.css';
// Baloo 2 Bold (the headline) is declared in styles.css from /fonts and preloaded in index.html.
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-600-italic.css';
import './styles.css';

if (prefersReducedMotion()) document.documentElement.classList.add('reduce-motion');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
