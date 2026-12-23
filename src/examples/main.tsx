import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/styles/shared.scss';
import '../app/app.scss';
import { countVisit, initI18n } from '../shared';
import { site } from '../app/site';
import de from '../app/locales/de.json';
import en from '../app/locales/en.json';
import { Examples } from './Examples';
import { printInLightTheme } from '../app/printTheme';

// examples_de.html and examples_en.html keep their legacy URLs (hard rule 1); the page fixes the language
const lang = document.documentElement.dataset.pageLang === 'de' ? 'de' : 'en';
const i18n = initI18n(site.languages, { de, en }, { lng: lang });
document.title = i18n.t('ex.docTitle');
if (site.counter) countVisit();

printInLightTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Examples lang={lang} />
  </StrictMode>,
);
