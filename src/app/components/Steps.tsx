import { useTranslation } from 'react-i18next';
import { pick, type Lang } from '../../shared';
import type { CalcResult } from '../../core/calc';
import { type ColorId, colorsFor, hasDensities, type LedType, TABLES } from '../../core/data';
import { fmt } from '../format';
import { type CalcState, recommendedDropIndex } from '../state';
import { NumberField, Segmented } from './fields';
import { StripDrawing } from './StripDrawing';

export interface StepProps {
  s: CalcState;
  set: (patch: Partial<CalcState>) => void;
  led: LedType;
  r: CalcResult;
}

/** Step 2 (CAL-21): strip length or number of LEDs, and the density (also used for injections). */
export function AmountStep({ s, set, led, r }: StepProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const dens = hasDensities(led);
  return (
    <section aria-labelledby="h-amount" className="d-grid gap-3">
      <h2 id="h-amount" className="h5 mb-0">
        {t('amount.title')}
      </h2>
      {dens && (
        <Segmented
          label={t('amount.mode')}
          value={s.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: 'length', label: t('amount.byLength') },
            { value: 'count', label: t('amount.byCount') },
          ]}
        />
      )}
      {dens && (
        <div>
          <Segmented
            label={t('amount.density')}
            value={s.ledsPerM ?? led.densities[0]!.ledsPerM}
            onChange={(ledsPerM) => set({ ledsPerM })}
            options={led.densities.map((d) => ({ value: d.ledsPerM, label: `${d.ledsPerM}` }))}
          />
          <div className="form-text">
            {(() => {
              const d = led.densities.find((x) => x.ledsPerM === s.ledsPerM);
              return d?.note ? `${pick(d.note, lang)}. ` : '';
            })()}
            {s.mode === 'count' ? t('amount.densityForInjection') : t('amount.densityHelp')}
          </div>
        </div>
      )}
      {dens && led.look && (
        <figure className="mb-0" data-testid="strip-scale">
          <StripDrawing
            className="wled-strip-scale"
            look={led.look}
            channels={led.channels}
            ledsPerM={s.ledsPerM ?? led.densities[0]!.ledsPerM}
          />
          <figcaption className="form-text mt-0">
            {t(led.look.segment > 1 ? 'amount.scaleCaptionGroup' : 'amount.scaleCaption', {
              density: s.ledsPerM ?? led.densities[0]!.ledsPerM,
              segment: led.look.segment,
              cm: fmt((led.look.segment * 100) / (s.ledsPerM ?? led.densities[0]!.ledsPerM), lang, 1, 0),
            })}
          </figcaption>
        </figure>
      )}
      {dens && s.mode === 'length' ? (
        <NumberField
          label={t('amount.length')}
          unit="m"
          value={s.lengthM}
          min={0.01}
          max={10000}
          onChange={(lengthM) => set({ lengthM })}
          invalidText={t('invalid.positive')}
          testId="length"
          help={t('amount.equals', { count: r.leds, formatted: fmt(r.leds, lang, 0) })}
        />
      ) : (
        <NumberField
          label={t('amount.count')}
          value={s.count}
          min={1}
          max={1_000_000}
          integer
          onChange={(count) => set({ count })}
          invalidText={t('invalid.integer')}
          testId="count"
          help={led.form === 'cob' ? t('amount.cobHelp') : t('amount.countHelp')}
        />
      )}
      {led.group !== null && led.group > 1 && r.leds > 0 && (
        <p className="small mb-0 wled-note">
          {t('amount.pixels', { pixels: fmt(Math.ceil(r.leds / led.group), lang, 0), group: led.group })}
        </p>
      )}
    </section>
  );
}

const SWATCH: Record<ColorId, string> = {
  r: 'linear-gradient(#e53935,#e53935)',
  g: 'linear-gradient(#43a047,#43a047)',
  b: 'linear-gradient(#1e88e5,#1e88e5)',
  rgb: 'conic-gradient(#e53935 0 33%,#43a047 0 66%,#1e88e5 0)',
  w: 'linear-gradient(#fff6dc,#fff6dc)',
  rgbw: 'conic-gradient(#e53935 0 25%,#43a047 0 50%,#1e88e5 0 75%,#fff6dc 0)',
};

/** Step 3: colour (white only for types with a white channel) and brightness. */
export function ColorStep({ s, set, led }: StepProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const offered = colorsFor(led);
  return (
    <section aria-labelledby="h-color" className="d-grid gap-3">
      <h2 id="h-color" className="h5 mb-0">
        {t('color.title')}
      </h2>
      <div>
        <div id="lbl-color" className="form-label fw-semibold mb-1">
          {t('color.color')}
        </div>
        <div className="row g-2" role="group" aria-labelledby="lbl-color">
          {TABLES.colors
            .filter((c) => offered.includes(c.id))
            .map((c) => (
              <div className="col-6 col-md-4" key={c.id}>
                <button
                  type="button"
                  className="card w-100 h-100 text-start wled-pick"
                  aria-pressed={s.color === c.id}
                  onClick={() => set({ color: c.id })}
                >
                  <span className="card-body p-2 d-flex gap-2 align-items-center">
                    <span className="wled-swatch" style={{ background: SWATCH[c.id] }} aria-hidden="true" />
                    <span>
                      <span className="d-block fw-semibold small">{pick(c.name, lang)}</span>
                      <span className="d-block small text-body-secondary">
                        {t('color.perLed', { w: fmt((led.powerPer150[c.id] / 150) * 1000, lang, 0) })}
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            ))}
        </div>
        <div className="form-text">{offered.includes('w') ? t('color.helpW') : t('color.help')}</div>
      </div>
      <div>
        <Segmented
          label={t('color.brightness')}
          value={s.brightness}
          onChange={(brightness) => set({ brightness })}
          options={TABLES.brightness.map((b, i) => ({ value: i, label: b.label }))}
        />
        <div className="form-text">{t('color.brightnessHelp')}</div>
      </div>
    </section>
  );
}

/** Step 4: supply wire and wire standard; advanced options folded (CAL-22, CAL-23). */
export function SupplyStep({ s, set, led, r }: StepProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const recommended = recommendedDropIndex(led.voltage);
  const advancedChanged = s.maxDrop !== 'auto' || s.laying !== 0 || TABLES.temperatures[s.temperature]!.celsius !== 25;
  return (
    <section aria-labelledby="h-supply" className="d-grid gap-3">
      <h2 id="h-supply" className="h5 mb-0">
        {t('supply.title')}
      </h2>
      <NumberField
        label={t('supply.length')}
        unit="m"
        value={s.wireCm / 100}
        min={0.01}
        max={1000}
        onChange={(m) => set({ wireCm: Math.max(1, Math.round(m * 100)) })}
        invalidText={t('invalid.positive')}
        testId="wire-length"
        help={t('supply.lengthHelp')}
      />
      <div>
        <Segmented
          label={t('supply.standard')}
          value={s.standard}
          onChange={(standard) => set({ standard })}
          options={[
            { value: 'eu', label: t('supply.eu') },
            { value: 'us', label: t('supply.us') },
          ]}
        />
        <div className="form-text">{t('supply.standardHelp')}</div>
      </div>
      <details className="wled-advanced" open={advancedChanged || undefined}>
        <summary className="fw-semibold">{t('supply.advanced')}</summary>
        <div className="d-grid gap-3 mt-2">
          <div>
            <label htmlFor="sel-drop" className="form-label fw-semibold mb-1">
              {t('supply.maxDrop')}
            </label>
            <select
              id="sel-drop"
              className="form-select"
              value={String(s.maxDrop)}
              onChange={(e) => set({ maxDrop: e.target.value === 'auto' ? 'auto' : Number(e.target.value) })}
            >
              <option value="auto">
                {t('supply.dropAuto', { v: pick(TABLES.voltageDrops[recommended]!.name, lang).split(' (')[0], voltage: led.voltage })}
              </option>
              {TABLES.voltageDrops.map((v, i) => (
                <option key={i} value={i}>
                  {pick(v.name, lang)}
                </option>
              ))}
            </select>
            <div className="form-text">
              {t('supply.dropHelp', { v: fmt(r.maxDropV, lang, 1), percent: fmt((r.maxDropV / led.voltage) * 100, lang, 0) })}
            </div>
          </div>
          <div>
            <label htmlFor="sel-laying" className="form-label fw-semibold mb-1">
              {t('supply.laying')}
            </label>
            <select id="sel-laying" className="form-select" value={s.laying} onChange={(e) => set({ laying: Number(e.target.value) })}>
              {TABLES.layings.map((l, i) => (
                <option key={i} value={i}>
                  {pick(l.name, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sel-temp" className="form-label fw-semibold mb-1">
              {t('supply.temperature')}
            </label>
            <select
              id="sel-temp"
              className="form-select"
              value={s.temperature}
              onChange={(e) => set({ temperature: Number(e.target.value) })}
            >
              {TABLES.temperatures.map((x, i) => (
                <option key={i} value={i}>
                  {x.celsius} °C
                </option>
              ))}
            </select>
          </div>
        </div>
      </details>
    </section>
  );
}
