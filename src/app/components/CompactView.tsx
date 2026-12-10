import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pick, type Lang } from '../../shared';
import { type CalcResult, defaultInjectionWireCm, MAX_INJECTIONS, psuMinimum } from '../../core/calc';
import { colorsFor, hasDensities, type LedType, TABLES } from '../../core/data';
import { PRODUCTS, productHints } from '../../core/products';
import { fmt, fmtA, fmtM, fmtMm2, fmtW } from '../format';
import { fuseName, whereKey } from '../labels';
import { faqUrl } from '../site';
import { type CalcState, recommendedDropIndex } from '../state';
import { Diagram, FuseIcon } from './Diagram';
import { CompactField, InfoButton, NumberField } from './fields';
import { DropBar, ShareBar } from './Results';
import { TypePicker } from './TypePicker';

interface CompactProps {
  s: CalcState;
  set: (patch: Partial<CalcState>) => void;
  onPickType: (l: LedType) => void;
  led: LedType;
  r: CalcResult;
  chosen: boolean;
  shareUrl: string;
}

/**
 * Compact view (CAL-33) for experienced users: every input on one surface, injections as a table,
 * the result next to it (below on phones). Explanations only behind "i"; the sketch is folded.
 * Same state, same calculation and same URL as the guided view.
 */
export function CompactView({ s, set, onPickType, led, r, chosen, shareUrl }: CompactProps) {
  const { t } = useTranslation();
  const typeLabel = useId();
  return (
    <div className="row g-4 mt-0 wled-compact">
      <div className="col-12 col-lg-7">
        <section aria-labelledby="h-c-leds">
          <h2 id="h-c-leds" className="wled-c-title">
            {t('compact.leds')}
          </h2>
          <div className="row g-2">
            <div className="col-12">
              <div id={typeLabel} className="wled-c-label">
                {t('steps.type')}
              </div>
              <TypePicker selected={s.led} onPick={onPickType} labelId={typeLabel} />
            </div>
            {chosen && <ColorFields s={s} set={set} led={led} />}
          </div>
          {chosen && <AmountFields s={s} set={set} led={led} r={r} />}
        </section>
        {chosen && <SupplyFields s={s} set={set} led={led} r={r} />}
        {chosen && r.injectionCount > 1 && <InjectionTable s={s} set={set} r={r} />}
      </div>
      <div className="col-12 col-lg-5">
        <div className="wled-sticky">
          {chosen ? (
            <CompactResults r={r} s={s} led={led} shareUrl={shareUrl} />
          ) : (
            <section id="results" className="wled-results wled-results-empty" aria-labelledby="h-results">
              <h2 id="h-results" className="h5">
                {t('results.title')}
              </h2>
              <p className="text-body-secondary mb-0">{t('compact.pickTypeHint')}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

type FieldProps = { s: CalcState; set: (patch: Partial<CalcState>) => void; led: LedType };

function ColorFields({ s, set, led }: FieldProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const offered = colorsFor(led);
  return (
    <>
      <div className="col-6">
        <CompactField id="c-color" label={t('compact.color')} info={offered.includes('w') ? t('color.helpW') : t('color.help')}>
          <select
            id="c-color"
            className="form-select form-select-sm"
            value={s.color}
            onChange={(e) => set({ color: e.target.value as CalcState['color'] })}
          >
            {TABLES.colors
              .filter((c) => offered.includes(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {pick(c.name, lang)}
                </option>
              ))}
          </select>
        </CompactField>
      </div>
      <div className="col-6">
        <CompactField id="c-brightness" label={t('compact.brightness')} info={t('color.brightnessHelp')}>
          <select
            id="c-brightness"
            className="form-select form-select-sm"
            value={s.brightness}
            onChange={(e) => set({ brightness: Number(e.target.value) })}
          >
            {TABLES.brightness.map((b, i) => (
              <option key={i} value={i}>
                {b.label}
              </option>
            ))}
          </select>
        </CompactField>
      </div>
    </>
  );
}

function AmountFields({ s, set, led, r }: FieldProps & { r: CalcResult }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const dens = hasDensities(led);
  const byLength = dens && s.mode === 'length';
  return (
    <div className="row g-2 mt-0 align-items-end">
      {dens && (
        <div className="col-12 col-md-4">
          <div id="c-mode-label" className="wled-c-label">
            {t('compact.amountBy')}
          </div>
          <div className="btn-group btn-group-sm w-100" role="group" aria-labelledby="c-mode-label">
            {(['length', 'count'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn ${s.mode === m ? 'btn-primary' : 'btn-outline-secondary'}`}
                aria-pressed={s.mode === m}
                onClick={() => set({ mode: m })}
              >
                {t(m === 'length' ? 'compact.byLength' : 'compact.byCount')}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="col-6 col-md-4">
        {byLength ? (
          <NumberField
            compact
            label={t('compact.length')}
            unit="m"
            value={s.lengthM}
            min={0.01}
            max={10000}
            onChange={(lengthM) => set({ lengthM })}
            invalidText={t('invalid.positive')}
            testId="length"
          />
        ) : (
          <NumberField
            compact
            label={t('compact.count')}
            value={s.count}
            min={1}
            max={1_000_000}
            integer
            onChange={(count) => set({ count })}
            invalidText={t('invalid.integer')}
            testId="count"
            info={led.form === 'cob' ? t('amount.cobHelp') : t('amount.countHelp')}
          />
        )}
      </div>
      {dens && (
        <div className="col-6 col-md-4">
          <CompactField
            id="c-density"
            label={t('amount.density')}
            info={s.mode === 'count' ? t('amount.densityForInjection') : t('amount.densityHelp')}
          >
            <select
              id="c-density"
              className="form-select form-select-sm"
              value={s.ledsPerM ?? led.densities[0]!.ledsPerM}
              onChange={(e) => set({ ledsPerM: Number(e.target.value) })}
            >
              {led.densities.map((d) => (
                <option key={d.ledsPerM} value={d.ledsPerM}>
                  {d.ledsPerM} {t('units.perM')}
                </option>
              ))}
            </select>
          </CompactField>
        </div>
      )}
      <div className="col-12 small text-body-secondary" data-testid="c-led-count">
        {byLength && t('amount.equals', { count: r.leds, formatted: fmt(r.leds, lang, 0) })}
        {led.group !== null && led.group > 1 && r.leds > 0 && (
          <>
            {byLength && ' · '}
            {t('compact.pixels', { pixels: fmt(Math.ceil(r.leds / led.group), lang, 0), group: led.group })}
          </>
        )}
      </div>
    </div>
  );
}

function SupplyFields({ s, set, led, r }: FieldProps & { r: CalcResult }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const recommended = recommendedDropIndex(led.voltage);
  return (
    <section aria-labelledby="h-c-supply" className="wled-c-group">
      <h2 id="h-c-supply" className="wled-c-title">
        {r.injectionCount > 1 ? t('compact.supplyToDist') : t('compact.supply')}
      </h2>
      <div className="row g-2">
        <div className="col-6 col-md-3">
          <NumberField
            compact
            label={t('compact.wireLength')}
            unit="m"
            value={s.wireCm / 100}
            min={0.01}
            max={1000}
            onChange={(m) => set({ wireCm: Math.max(1, Math.round(m * 100)) })}
            invalidText={t('invalid.positive')}
            testId="wire-length"
            info={t('supply.lengthHelp')}
          />
        </div>
        <div className="col-6 col-md-3">
          <CompactField id="c-standard" label={t('compact.standard')} info={t('supply.standardHelp')}>
            <select
              id="c-standard"
              className="form-select form-select-sm"
              value={s.standard}
              onChange={(e) => set({ standard: e.target.value as CalcState['standard'] })}
            >
              <option value="eu">{t('supply.eu')}</option>
              <option value="us">{t('supply.us')}</option>
            </select>
          </CompactField>
        </div>
        <div className="col-12 col-md-6">
          <CompactField
            id="c-drop"
            label={t('compact.maxDrop')}
            info={t('supply.dropHelp', { v: fmt(r.maxDropV, lang, 1), percent: fmt((r.maxDropV / led.voltage) * 100, lang, 0) })}
          >
            <select
              id="c-drop"
              className="form-select form-select-sm"
              value={String(s.maxDrop)}
              onChange={(e) => set({ maxDrop: e.target.value === 'auto' ? 'auto' : Number(e.target.value) })}
            >
              <option value="auto">
                {t('compact.dropAuto', { v: pick(TABLES.voltageDrops[recommended]!.name, lang).split(' (')[0] })}
              </option>
              {TABLES.voltageDrops.map((v, i) => (
                <option key={i} value={i}>
                  {pick(v.name, lang)}
                </option>
              ))}
            </select>
          </CompactField>
        </div>
        <div className="col-8">
          <CompactField id="c-laying" label={t('compact.laying')}>
            <select
              id="c-laying"
              className="form-select form-select-sm"
              value={s.laying}
              onChange={(e) => set({ laying: Number(e.target.value) })}
            >
              {TABLES.layings.map((l, i) => (
                <option key={i} value={i}>
                  {pick(l.name, lang)}
                </option>
              ))}
            </select>
          </CompactField>
        </div>
        <div className="col-4">
          <CompactField id="c-temp" label={t('compact.temperature')}>
            <select
              id="c-temp"
              className="form-select form-select-sm"
              value={s.temperature}
              onChange={(e) => set({ temperature: Number(e.target.value) })}
            >
              {TABLES.temperatures.map((x, i) => (
                <option key={i} value={i}>
                  {x.celsius} °C
                </option>
              ))}
            </select>
          </CompactField>
        </div>
      </div>
    </section>
  );
}

function InjectionTable({ s, set, r }: { s: CalcState; set: (patch: Partial<CalcState>) => void; r: CalcResult }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [gndOpen, setGndOpen] = useState(false);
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
    <section aria-labelledby="h-c-inj" className="wled-c-group">
      <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2">
        <div className="d-flex align-items-center gap-1">
          <h2 id="h-c-inj" className="wled-c-title mb-0">
            {t('compact.injections', { count })}
          </h2>
          {r.injectionPlanning && (
            <InfoButton label={t('steps.injections')} open={gndOpen} onToggle={() => setGndOpen(!gndOpen)} controls="c-inj-info" />
          )}
        </div>
        {r.injectionPlanning && (
          <div className="form-check form-check-sm mb-0 small">
            <input
              className="form-check-input"
              type="checkbox"
              id="c-noend"
              checked={s.noEndInjection}
              onChange={(e) => set({ noEndInjection: e.target.checked })}
            />
            <label className="form-check-label" htmlFor="c-noend">
              {t('inj.noEnd')}
            </label>
          </div>
        )}
      </div>
      {gndOpen && (
        <div id="c-inj-info" className="form-text mt-1">
          {t(`results.where.${whereKey(count, s.noEndInjection)}`)}. {t('inj.lengthHelp')} {t('inj.gndNote')} {t('inj.noEndHelp')}
        </div>
      )}
      {count > MAX_INJECTIONS && <p className="small text-danger mt-1 mb-0">{t('results.tooManyInjections', { count })}</p>}
      {r.injectionPlanning && (
        <div className="table-responsive mt-1">
          <table className="table table-sm align-middle mb-0 wled-c-inj">
            <thead>
              <tr className="small text-body-secondary">
                <th scope="col">
                  <span className="visually-hidden">{t('steps.injections')}</span>
                </th>
                <th scope="col">{t('compact.wireLength')}</th>
                <th scope="col">{t('results.current')}</th>
                <th scope="col">{t('inj.wire')}</th>
                <th scope="col">{t('results.fuse')}</th>
                <th scope="col">{t('inj.drop')}</th>
              </tr>
            </thead>
            <tbody>
              {r.injections.map((inj) => {
                const bad = inj.dropTooHigh || inj.wireOverload || inj.fuseOverload;
                return [
                  <tr key={inj.n} className={bad ? 'table-danger' : undefined} data-testid={`inj-${inj.n}`}>
                    <th scope="row">L{inj.n}</th>
                    <td className="wled-c-inj-len">
                      <NumberField
                        compact
                        hideLabel
                        label={t('inj.length', { n: inj.n })}
                        unit="m"
                        value={wire(inj.n) / 100}
                        min={0.01}
                        max={1000}
                        onChange={(m) => setWire(inj.n, Math.max(1, Math.round(m * 100)))}
                        invalidText={t('invalid.positive')}
                      />
                    </td>
                    <td className="text-nowrap">{fmtA(inj.current, lang)}</td>
                    <td className="text-nowrap">
                      {fmtMm2(inj.wire.mm2, lang)} <span className="text-body-secondary small d-none d-sm-inline">AWG {inj.wire.awg}</span>
                    </td>
                    <td className="text-nowrap">
                      <span className="d-inline-flex align-items-center gap-1">
                        <FuseIcon index={inj.fuse.index} size={14} />
                        {fmt(inj.fuse.rating, lang, 1, 0)} A
                      </span>
                    </td>
                    <td className="wled-c-inj-drop">
                      <DropBar drop={inj.totalDrop} max={r.maxDropV} lang={lang} />
                    </td>
                  </tr>,
                  bad && (
                    <tr key={`${inj.n}-w`} className="table-danger">
                      <td colSpan={6} className="small text-danger pt-0">
                        {inj.dropTooHigh ? t('inj.tooLong') : t('inj.overload')}
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** one-line status (CAL-04), the explanation behind "i" */
function CompactStatus({ r }: { r: CalcResult }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [open, setOpen] = useState(false);
  if (r.leds <= 0) return null;
  const [tone, text, help]: [string, string, string | null] = !r.supply.ok
    ? ['danger', t(r.supply.reason === 'fuse' ? 'results.failFuse' : 'results.failWire'), t('results.failHelp')]
    : r.injectionCount > MAX_INJECTIONS
      ? ['danger', t('results.tooManyInjections', { count: r.injectionCount }), t('results.failHelp')]
      : r.injectionCount > 1
        ? [
            'warning',
            t('results.injectionsNeeded', { count: r.injectionCount }),
            t('results.injectionsWhy', { max: fmt(r.injectionMaxCurrent, lang, 1, 0) }),
          ]
        : r.supply.dropTooHigh
          ? ['warning', t('results.dropTooHigh'), t('results.dropHelp')]
          : ['success', t('results.allGood'), null];
  return (
    <div className={`wled-c-status text-${tone}-emphasis bg-${tone}-subtle border border-${tone}-subtle`} role="status">
      <div className="d-flex align-items-center gap-1">
        <strong className="small">{text}</strong>
        {help && <InfoButton label={text} open={open} onToggle={() => setOpen(!open)} controls="c-status-info" />}
      </div>
      {help && open && (
        <div id="c-status-info" className="small mt-1">
          {help}
        </div>
      )}
    </div>
  );
}

function CompactResults({ r, s, led, shareUrl }: { r: CalcResult; s: CalcState; led: LedType; shareUrl: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const psu = psuMinimum(r.current, r.voltage);
  const hints = productHints(r);
  const sup = r.supply;
  // a folded <details> is not printed: unfold the sketch while printing, then restore (CAL-07)
  const sketch = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let wasOpen = false;
    const before = () => {
      wasOpen = sketch.current?.open ?? false;
      if (sketch.current) sketch.current.open = true;
    };
    const after = () => {
      if (sketch.current) sketch.current.open = wasOpen;
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  const tiles: [string, string, string][] = [
    [t('compact.power'), fmtW(r.power, lang), 'power'],
    [t('results.current'), fmtA(r.current, lang), 'current'],
    [t('compact.psu'), `${fmt(Math.ceil(psu.watts), lang, 0)} W`, 'psu'],
    [t('compact.standby'), `${fmt(r.standby, lang, 2)} W`, 'standby'],
  ];
  return (
    <section id="results" aria-labelledby="h-results" className="wled-results wled-c-results">
      <h2 id="h-results" className="h6 text-uppercase text-body-secondary mb-2">
        {t('results.title')}
      </h2>
      <CompactStatus r={r} />
      <div className="row g-2 mb-2">
        {tiles.map(([label, value, id]) => (
          <div className="col-6 col-sm-3 col-lg-6 col-xl-3" key={id}>
            <div className="wled-tile wled-c-tile h-100">
              <div className="small text-body-secondary">{label}</div>
              <div className="fw-semibold" data-testid={id}>
                {value}
              </div>
            </div>
          </div>
        ))}
      </div>
      <dl className="wled-dl wled-dl-tight mb-2 small">
        <dt>{t('compact.wire', { m: fmtM(r.wireCm, lang) })}</dt>
        <dd data-testid="wire">
          {sup.ok ? (
            <>
              <strong>{fmtMm2(sup.wire.mm2, lang)}</strong> <span className="text-body-secondary">AWG {sup.wire.awg}</span>
            </>
          ) : (
            <span className="text-danger">{sup.reason === 'wire' ? t('results.wireTooHigh') : '–'}</span>
          )}
        </dd>
        <dt>{t('results.fuse')}</dt>
        <dd data-testid="fuse">
          {sup.fuse ? (
            <span className="d-inline-flex align-items-center gap-1">
              <FuseIcon index={sup.fuse.index} size={16} />
              <strong>{fuseName(sup.fuse.index, lang)}</strong>
            </span>
          ) : (
            <span className="text-danger">{t('results.fuseTooHigh')}</span>
          )}
        </dd>
        <dt>{t('inj.drop')}</dt>
        <dd data-testid="drop">{sup.ok ? <DropBar drop={sup.totalDrop} max={r.maxDropV} lang={lang} /> : '–'}</dd>
        {led.group !== null && led.group > 1 && (
          <>
            <dt>{t('compact.wledPixels')}</dt>
            <dd>{fmt(Math.ceil(r.leds / led.group), lang, 0)}</dd>
          </>
        )}
        <dt>{t('results.injections')}</dt>
        <dd data-testid="injections">
          <strong>{r.injectionCount}</strong>{' '}
          <span className="text-body-secondary">{t(`results.where.${whereKey(r.injectionCount, s.noEndInjection)}`)}</span>
        </dd>
      </dl>
      <details ref={sketch} className="wled-c-sketch" data-testid="c-sketch">
        <summary className="small fw-semibold">{t('compact.sketch')}</summary>
        <div className="mt-2">
          <Diagram r={r} color={s.color} noEnd={s.noEndInjection} />
        </div>
      </details>
      {hints.length > 0 && (
        <p className="small mb-0 mt-2">
          <span className="text-body-secondary">{pick(PRODUCTS.label, lang)}:</span>{' '}
          {hints.map((p, i) => (
            <span key={p.id} data-product={p.id}>
              {i > 0 && ' · '}
              <a href={p.url} target="_blank" rel="noopener">
                {pick(p.name, lang)}
              </a>
            </span>
          ))}
        </p>
      )}
      <ShareBar url={shareUrl} />
      <p className="small text-body-secondary mt-2 mb-0">
        {t('results.learnMore')} <a href={faqUrl('fuse', lang)}>{t('results.faqFuse')}</a> ·{' '}
        <a href={faqUrl('cable', lang)}>{t('results.faqCable')}</a> · <a href={faqUrl('injection', lang)}>{t('results.faqInjection')}</a>
      </p>
    </section>
  );
}
