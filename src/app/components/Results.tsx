import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pick, type Lang } from '../../shared';
import { type CalcResult, MAX_INJECTIONS, psuMinimum } from '../../core/calc';
import type { ColorId } from '../../core/data';
import { PRODUCTS, productHints } from '../../core/products';
import { fmt, fmtA, fmtM, fmtMm2, fmtV, fmtW } from '../format';
import { fuseName, whereKey } from '../labels';
import { faqUrl } from '../site';
import { Diagram, FuseIcon } from './Diagram';

export interface ResultsProps {
  r: CalcResult;
  color: ColorId;
  noEnd: boolean;
  onPlanInjections: () => void;
  shareUrl: string;
  /** the injection step shows its own sketch next to the inputs */
  hideDiagram?: boolean;
}

/** Status line on top of the results: the one thing the user has to know (CAL-04, CAL-27). */
export function Status({ r, onPlanInjections }: { r: CalcResult; onPlanInjections?: (() => void) | undefined }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  if (r.leds <= 0) return null;
  const plan = onPlanInjections && (
    <button type="button" className="btn btn-sm btn-primary mt-2 d-print-none" onClick={onPlanInjections} data-testid="plan-injections">
      {t('results.planInjections', { count: r.injectionCount })}
    </button>
  );
  if (!r.supply.ok)
    return (
      <div className="alert alert-danger mb-3" role="status">
        <strong className="d-block">{t(r.supply.reason === 'fuse' ? 'results.failFuse' : 'results.failWire')}</strong>
        <span className="small">{t('results.failHelp')}</span>
        {r.injectionPlanning && <div>{plan}</div>}
      </div>
    );
  if (r.injectionCount > MAX_INJECTIONS)
    return (
      <div className="alert alert-danger mb-3" role="status">
        <strong className="d-block">{t('results.tooManyInjections', { count: r.injectionCount })}</strong>
        <span className="small">{t('results.failHelp')}</span>
      </div>
    );
  if (r.injectionCount > 1)
    return (
      <div className="alert alert-warning mb-3" role="status">
        <strong className="d-block">{t('results.injectionsNeeded', { count: r.injectionCount })}</strong>
        <span className="small">{t('results.injectionsWhy', { max: fmt(r.injectionMaxCurrent, lang, 1, 0) })}</span>
        <div>{plan}</div>
      </div>
    );
  if (r.supply.dropTooHigh)
    return (
      <div className="alert alert-warning mb-3" role="status">
        <strong className="d-block">{t('results.dropTooHigh')}</strong>
        <span className="small">{t('results.dropHelp')}</span>
      </div>
    );
  return (
    <div className="alert alert-success mb-3" role="status">
      <strong>{t('results.allGood')}</strong>
    </div>
  );
}

function Tile({ label, value, sub, testId }: { label: string; value: string; sub?: string; testId?: string }) {
  return (
    <div className="col-6">
      <div className="wled-tile h-100">
        <div className="small text-body-secondary">{label}</div>
        <div className="fs-5 fw-semibold" data-testid={testId}>
          {value}
        </div>
        {sub && <div className="small text-body-secondary">{sub}</div>}
      </div>
    </div>
  );
}

export function DropBar({ drop, max, lang }: { drop: number; max: number; lang: Lang }) {
  const pct = Math.min(100, (drop / max) * 100);
  const bad = drop > max;
  return (
    <div className="d-flex align-items-center gap-2">
      <div
        className="progress flex-grow-1"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Number(drop.toFixed(3))}
        aria-label={`${fmtV(drop, lang)} / ${fmtV(max, lang)}`}
        style={{ height: 8 }}
      >
        <div className={`progress-bar ${bad ? 'bg-danger' : pct > 80 ? 'bg-warning' : 'bg-success'}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`small text-nowrap ${bad ? 'text-danger fw-semibold' : ''}`}>
        {fmtV(drop, lang)} / {fmtV(max, lang)}
      </span>
    </div>
  );
}

export function Results({ r, color, noEnd, onPlanInjections, shareUrl, hideDiagram }: ResultsProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const psu = psuMinimum(r.current, r.voltage);
  const hints = productHints(r);
  const s = r.supply;
  return (
    <section id="results" aria-labelledby="h-results" className="wled-results">
      <h2 id="h-results" className="h5">
        {t('results.title')}
      </h2>
      <Status r={r} onPlanInjections={hideDiagram ? undefined : onPlanInjections} />
      <div className="row g-2 mb-3">
        <Tile
          label={t('results.power')}
          value={fmtW(r.power, lang)}
          sub={t('results.ledsAt', { count: r.leds, formatted: fmt(r.leds, lang, 0), v: r.voltage })}
          testId="power"
        />
        <Tile label={t('results.current')} value={fmtA(r.current, lang)} testId="current" />
        <Tile
          label={t('results.psu')}
          value={`${fmt(Math.ceil(psu.watts), lang, 0)} W`}
          sub={t('results.psuSub', { a: fmtA(psu.amps, lang) })}
          testId="psu"
        />
        <Tile label={t('results.standby')} value={`${fmt(r.standby, lang, 2)} W`} testId="standby" />
      </div>

      <h3 className="h6 text-uppercase text-body-secondary">
        {r.injectionCount > 1 ? t('results.supplyToDist', { m: fmtM(r.wireCm, lang) }) : t('results.supply', { m: fmtM(r.wireCm, lang) })}
      </h3>
      <dl className="wled-dl mb-3">
        <dt>{t('results.wire')}</dt>
        <dd data-testid="wire">
          {s.ok ? (
            <>
              <strong>{fmtMm2(s.wire.mm2, lang)}</strong> <span className="text-body-secondary">(AWG {s.wire.awg})</span>
            </>
          ) : (
            <span className="text-danger">{s.reason === 'wire' ? t('results.wireTooHigh') : '–'}</span>
          )}
        </dd>
        <dt>{t('results.fuse')}</dt>
        <dd data-testid="fuse">
          {s.fuse ? (
            <span className="d-inline-flex align-items-center gap-2">
              <FuseIcon index={s.fuse.index} />
              <strong>{fuseName(s.fuse.index, lang)}</strong>
            </span>
          ) : (
            <span className="text-danger">{t('results.fuseTooHigh')}</span>
          )}
          <div className="small text-body-secondary">{t('results.fuseType')}</div>
        </dd>
        <dt>{t('results.drop')}</dt>
        <dd data-testid="drop">{s.ok ? <DropBar drop={s.totalDrop} max={r.maxDropV} lang={lang} /> : '–'}</dd>
        <dt>{t('results.injections')}</dt>
        <dd data-testid="injections">
          <strong>{r.injectionCount}</strong>{' '}
          <span className="text-body-secondary">{t(`results.where.${whereKey(r.injectionCount, noEnd)}`)}</span>
        </dd>
      </dl>

      {!hideDiagram && <Diagram r={r} color={color} noEnd={noEnd} />}

      {hints.length > 0 && (
        <aside className="wled-hints mt-3" aria-label={pick(PRODUCTS.label, lang)}>
          <div className="small text-body-secondary mb-1">{pick(PRODUCTS.label, lang)}</div>
          <ul className="list-unstyled mb-0 d-grid gap-1">
            {hints.map((p) => (
              <li key={p.id} className="small" data-product={p.id}>
                <a href={p.url} target="_blank" rel="noopener">
                  {pick(p.name, lang)}
                </a>
                : {pick(p.text, lang)}
              </li>
            ))}
          </ul>
        </aside>
      )}

      <ShareBar url={shareUrl} />
      <p className="small text-body-secondary mt-3 mb-0">
        {t('results.learnMore')} <a href={faqUrl('fuse', lang)}>{t('results.faqFuse')}</a> ·{' '}
        <a href={faqUrl('cable', lang)}>{t('results.faqCable')}</a> · <a href={faqUrl('injection', lang)}>{t('results.faqInjection')}</a>
      </p>
    </section>
  );
}

/** copy link (CAL-03) and print / save as PDF (CAL-07) */
export function ShareBar({ url }: { url: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <div className="d-flex flex-wrap gap-2 mt-3 d-print-none">
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(
            () => setCopied(true),
            () => setCopied(false),
          );
          setTimeout(() => setCopied(false), 2500);
        }}
      >
        {copied ? t('results.copied') : t('results.copyLink')}
      </button>
      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => window.print()}>
        {t('results.print')}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {copied ? t('results.copied') : ''}
      </span>
    </div>
  );
}
