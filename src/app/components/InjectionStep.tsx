import { useTranslation } from 'react-i18next';
import type { Lang } from '../../shared';
import { defaultInjectionWireCm, MAX_INJECTIONS } from '../../core/calc';
import { fmtA, fmtMm2 } from '../format';
import { Diagram, FuseIcon } from './Diagram';
import { NumberField } from './fields';
import { fuseName, whereKey } from '../labels';
import { DropBar } from './Results';
import type { StepProps } from './Steps';

/**
 * Step 5 (CAL-27, CAL-28): power injections. Offered actively as soon as one injection is not enough;
 * each injection gets its own wire length and a result card with fuse, cross-section and drop.
 */
export function InjectionStep({ s, set, r }: StepProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const count = r.injectionCount;
  const wire = (n: number) => s.injectionWireCm[n - 1] ?? defaultInjectionWireCm(n);
  const setWire = (n: number, cm: number) => {
    const next = Array.from(
      { length: Math.max(s.injectionWireCm.length, n) },
      (_, i) => s.injectionWireCm[i] ?? defaultInjectionWireCm(i + 1),
    );
    next[n - 1] = cm;
    set({ injectionWireCm: next });
  };

  return (
    <section aria-labelledby="h-inj" className="d-grid gap-3">
      <h2 id="h-inj" className="h5 mb-0">
        {t('inj.title')}
      </h2>
      {count <= 1 && <p className="alert alert-success mb-0">{t('inj.notNeeded')}</p>}
      {count > MAX_INJECTIONS && <p className="alert alert-danger mb-0">{t('results.tooManyInjections', { count })}</p>}
      {r.injectionPlanning && (
        <>
          <p className="mb-0">
            {t('inj.intro', { count })}{' '}
            <span className="text-body-secondary">{t(`results.where.${whereKey(count, s.noEndInjection)}`)}</span>
          </p>
          <div className="form-check form-switch d-print-none">
            <input
              className="form-check-input"
              type="checkbox"
              role="switch"
              id="sw-noend"
              checked={s.noEndInjection}
              onChange={(e) => set({ noEndInjection: e.target.checked })}
            />
            <label className="form-check-label" htmlFor="sw-noend">
              {t('inj.noEnd')}
            </label>
            <div className="form-text">{t('inj.noEndHelp')}</div>
          </div>
          <Diagram r={r} color={s.color} noEnd={s.noEndInjection} />
          <p className="small text-body-secondary mb-0 d-print-none">{t('inj.lengthHelp')}</p>
          <div className="row g-2">
            {r.injections.map((inj) => (
              <div className="col-12 col-md-6" key={inj.n}>
                <div
                  className={`card h-100 ${inj.dropTooHigh || inj.wireOverload || inj.fuseOverload ? 'border-danger' : ''}`}
                  data-testid={`inj-${inj.n}`}
                >
                  <div className="card-body p-2 d-grid gap-2">
                    <div className="d-flex justify-content-between align-items-baseline">
                      <strong>
                        L{inj.n} · {t(`inj.pos.${inj.position}`)}
                      </strong>
                      <span className="small text-body-secondary">{fmtA(inj.current, lang)}</span>
                    </div>
                    <NumberField
                      label={t('inj.length', { n: inj.n })}
                      unit="m"
                      value={wire(inj.n) / 100}
                      min={0.01}
                      max={1000}
                      onChange={(m) => setWire(inj.n, Math.max(1, Math.round(m * 100)))}
                      invalidText={t('invalid.positive')}
                    />
                    <dl className="wled-dl wled-dl-tight mb-0 small">
                      <dt>{t('inj.wire')}</dt>
                      <dd>
                        <strong>{fmtMm2(inj.wire.mm2, lang)}</strong> <span className="text-body-secondary">(AWG {inj.wire.awg})</span>
                      </dd>
                      <dt>{t('results.fuse')}</dt>
                      <dd className="d-flex align-items-center gap-2">
                        <FuseIcon index={inj.fuse.index} size={16} />
                        {fuseName(inj.fuse.index, lang)}
                      </dd>
                      <dt>{t('inj.drop')}</dt>
                      <dd>
                        <DropBar drop={inj.totalDrop} max={r.maxDropV} lang={lang} />
                      </dd>
                    </dl>
                    {inj.dropTooHigh && <div className="small text-danger">{t('inj.tooLong')}</div>}
                    {(inj.wireOverload || inj.fuseOverload) && <div className="small text-danger">{t('inj.overload')}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="small text-body-secondary mb-0">{t('inj.gndNote')}</p>
        </>
      )}
    </section>
  );
}
