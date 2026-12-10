import { useTranslation } from 'react-i18next';

/**
 * "Estimation only" notes of the legacy page (L02b…L02k), wording kept; the two safety notes first.
 * Folded by default, like the legacy accordion, but with a visible warning line.
 */
const KEYS = ['norm', 'fire', 'basis', 'cable', 'simplify', 'fuseData', 'injection', 'ledData', 'physical', 'cob'] as const;

export function Notes() {
  const { t } = useTranslation();
  return (
    <details className="wled-notes small mb-1">
      <summary>
        <strong className="text-danger-emphasis">{t('notes.attention')}</strong> {t('notes.summary')}
      </summary>
      <ul className="mt-2 mb-0">
        {KEYS.map((k) => (
          <li key={k} className={k === 'norm' || k === 'fire' ? 'text-danger-emphasis' : undefined}>
            {t(`notes.${k}`)}
          </li>
        ))}
      </ul>
    </details>
  );
}
