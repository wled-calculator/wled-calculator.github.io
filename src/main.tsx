import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './shared/styles/shared.scss';
import './app/app.scss';
import { countVisit, initI18n } from './shared';
import { App } from './app/App';
import { legacyLangQuery } from './app/legacy';
import { printInLightTheme } from './app/printTheme';
import { site } from './app/site';
import de from './app/locales/de.json';
import en from './app/locales/en.json';

// legacy links use ?lang=deutsch / ?lang=english (URL stays valid, hard rule 1)
const fixed = legacyLangQuery(location.search);
if (fixed !== null) history.replaceState(null, '', `${location.pathname}${fixed}${location.hash}`);

const i18n = initI18n(site.languages, { de, en });
document.title = i18n.t('app.docTitle');
i18n.on('languageChanged', () => (document.title = i18n.t('app.docTitle')));
if (site.counter) countVisit();
printInLightTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
