import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pick, type Lang } from '../../shared';
import { LEDS, type LedType } from '../../core/data';
import { faqUrl } from '../site';
import { StripThumb } from './StripThumb';

type Filter = { voltage: number | null; channels: LedType['channels'] | null; form: 'strip' | 'cob' | 'other' | null };
const formGroup = (l: LedType): Filter['form'] => (l.form === 'strip' ? 'strip' : l.form === 'cob' ? 'cob' : 'other');

/** Step 1 (CAL-20, CAL-21): LED type as picture cards with filters by voltage, channels and form. */
export function TypeStep({ selected, onPick }: { selected: string | null; onPick: (l: LedType) => void }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [f, setF] = useState<Filter>({ voltage: null, channels: null, form: null });
  const shown = LEDS.filter(
    (l) =>
      (f.voltage === null || l.voltage === f.voltage) &&
      (f.channels === null || l.channels === f.channels) &&
      (f.form === null || formGroup(l) === f.form),
  );

  const chips = <K extends keyof Filter>(key: K, values: { v: Filter[K]; label: string }[]) => {
    const name = t(`type.filter.${key as keyof Filter}`);
    return (
      <div className="d-flex flex-wrap gap-1" role="group" aria-label={name}>
        <span className="small text-body-secondary me-1 align-self-center wled-filter-label">{name}</span>
        {values.map(({ v, label }) => (
          <button
            key={String(v)}
            type="button"
            className={`btn btn-sm rounded-pill ${f[key] === v ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={f[key] === v}
            onClick={() => setF({ ...f, [key]: v })}
          >
            {label}
          </button>
        ))}
      </div>
    );
  };

  return (
    <section aria-labelledby="h-type">
      <h2 id="h-type" className="h5">
        {t('type.title')}
      </h2>
      <p className="text-body-secondary small mb-2">{t('type.intro')}</p>
      <div className="d-grid gap-2 mb-3">
        {chips('voltage', [
          { v: null, label: t('type.all') },
          { v: 5, label: '5 V' },
          { v: 12, label: '12 V' },
          { v: 24, label: '24 V' },
        ])}
        {chips('channels', [
          { v: null, label: t('type.all') },
          { v: 'rgb', label: 'RGB' },
          { v: 'rgbw', label: 'RGBW' },
          { v: 'rgbcct', label: 'RGB+CCT' },
        ])}
        {chips('form', [
          { v: null, label: t('type.all') },
          { v: 'strip', label: t('type.form.strip') },
          { v: 'cob', label: t('type.form.cob') },
          { v: 'other', label: t('type.form.other') },
        ])}
      </div>
      <p className="small text-body-secondary" aria-live="polite">
        {t('type.count', { count: shown.length })}
      </p>
      <div className="row g-2">
        {shown.map((l) => (
          <div className="col-12 col-sm-6 col-lg-4 col-xxl-3" key={l.id}>
            <button
              type="button"
              className="card w-100 h-100 text-start wled-pick"
              aria-pressed={selected === l.id}
              data-led={l.id}
              onClick={() => onPick(l)}
            >
              <span className="wled-thumb-box" aria-hidden="true">
                <StripThumb led={l} />
              </span>
              <span className="card-body p-2">
                <span className="d-block">
                  <span className="d-block fw-semibold">{l.name}</span>
                  <span className="d-flex flex-wrap gap-1 my-1">
                    <span className="badge text-bg-secondary">{l.voltage} V</span>
                    <span className="badge border text-body">{l.channels === 'rgbcct' ? 'RGB+CCT' : l.channels.toUpperCase()}</span>
                    {l.clockLine && <span className="badge border text-body">{t('type.clock')}</span>}
                  </span>
                  <span className="d-block small text-body-secondary">{pick(l.description, lang)}</span>
                  {l.densities.length > 0 && (
                    <span className="d-block small text-body-secondary">
                      {l.densities.map((d) => d.ledsPerM).join(' · ')} {t('units.perM')}
                    </span>
                  )}
                </span>
              </span>
            </button>
          </div>
        ))}
      </div>
      {shown.length === 0 && <p className="alert alert-secondary mt-2">{t('type.none')}</p>}
      <p className="small text-body-secondary mt-3 mb-0">
        {t('type.unknown')} <a href={faqUrl('stripTypes', lang)}>{t('type.unknownLink')}</a>
      </p>
    </section>
  );
}
