import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppFooter, AppHeader, browserRegionHints, isNorthAmerica, type Lang, pick, RainbowTitle } from '../shared';
import { calculate } from '../core/calc';
import { ledById, TABLES } from '../core/data';
import { CompactView } from './components/CompactView';
import { InjectionStep } from './components/InjectionStep';
import { Notes } from './components/Notes';
import { Results } from './components/Results';
import { AmountStep, ColorStep, type StepProps, SupplyStep } from './components/Steps';
import { TypeStep } from './components/TypeStep';
import { fmt, fmtA, fmtM, fmtMm2, fmtW } from './format';
import { site, titleColors } from './site';
import { type CalcState, fallbackLed, type Step, STEPS, toCalcInput, withLed } from './state';
import { buildUrl, initialState, initialView, storedView, storeView, type View } from './url';

export function App() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [s, setS] = useState<CalcState>(() => initialState(location.search, isNorthAmerica(browserRegionHints())));
  const [step, setStep] = useState<Step>(() => (s.led ? 'supply' : 'type'));
  const [view, setViewState] = useState<View>(() => initialView(location.search, storedView()));
  const setView = (v: View) => {
    setViewState(v);
    storeView(v);
  };
  const stepTop = useRef<HTMLDivElement>(null);
  const led = (s.led && ledById.get(s.led)) || fallbackLed();
  const r = useMemo(() => calculate(toCalcInput(s)), [s]);
  const chosen = s.led !== null;

  useEffect(() => {
    history.replaceState(null, '', buildUrl(s, location, view));
  }, [s, view]);

  const set = (patch: Partial<CalcState>) => setS((cur) => ({ ...cur, ...patch }));
  const go = (next: Step) => {
    setStep(next);
    // bring the new step into view on small screens, where it may start below the fold
    requestAnimationFrame(() => {
      const el = stepTop.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
    });
  };
  const toResults = () => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const summary: Record<Step, string | null> = {
    type: chosen ? `${led.name} ${led.voltage} V` : null,
    amount: chosen
      ? s.mode === 'length' && led.densities.length
        ? `${fmt(s.lengthM, lang, 2, 0)} m · ${r.leds} LEDs`
        : `${r.leds} LEDs`
      : null,
    color: chosen ? `${pick(TABLES.colors.find((c) => c.id === s.color)!.name, lang)} · ${TABLES.brightness[s.brightness]!.label}` : null,
    supply: chosen ? `${fmtM(s.wireCm, lang)} · ${s.standard.toUpperCase()}` : null,
    injections: chosen ? (r.injectionCount > 1 ? String(r.injectionCount) : t('steps.notNeeded')) : null,
  };
  const props: StepProps = { s, set, led, r };
  const nextOf = (st: Step): Step | null => {
    if (st === 'supply') return r.injectionCount > 1 ? 'injections' : null;
    if (st === 'injections') return null;
    return STEPS[STEPS.indexOf(st) + 1]!;
  };
  const next = nextOf(step);
  const shareUrl =
    typeof location === 'undefined' ? '' : location.origin + buildUrl(s, { pathname: location.pathname, search: '', hash: '' }, view);

  return (
    <>
      <AppHeader site={site} />
      <main id="main" className={`container pb-4${chosen ? ' wled-has-bar' : ''}`}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <RainbowTitle text={pick(site.title, lang)} colors={titleColors} />
          <ViewSwitch view={view} onChange={setView} />
        </div>
        {view === 'guided' && <p className="text-body-secondary mb-2">{t('app.subtitle')}</p>}
        <Notes />
        {view === 'compact' ? (
          <CompactView
            s={s}
            set={set}
            onPickType={(l) => setS((cur) => withLed(cur, l))}
            led={led}
            r={r}
            chosen={chosen}
            shareUrl={shareUrl}
          />
        ) : (
          <div className="row g-4 mt-0">
            <div className={step === 'type' ? 'col-12' : 'col-12 col-lg-7'} ref={stepTop}>
              <nav aria-label={t('steps.label')} className="d-flex flex-wrap gap-2 mb-3 d-print-none">
                {STEPS.map((st, i) => {
                  const reachable = st === 'type' || chosen;
                  const optional = st === 'injections' && r.injectionCount <= 1;
                  return (
                    <button
                      key={st}
                      type="button"
                      className={`btn btn-sm rounded-pill ${step === st ? 'btn-primary' : 'btn-outline-secondary'}${optional && step !== st ? ' wled-pill-muted' : ''}`}
                      disabled={!reachable}
                      aria-current={step === st ? 'step' : undefined}
                      data-step={st}
                      onClick={() => go(st)}
                    >
                      {summary[st] && st !== 'injections' ? '✓' : i + 1} {t(`steps.${st}`)}
                      {summary[st] ? `: ${summary[st]}` : ''}
                    </button>
                  );
                })}
              </nav>
              {/* the injection plan with its sketch belongs on paper too, the other steps are only inputs (CAL-07) */}
              <div className={`wled-step${step === 'injections' && r.injectionPlanning ? ' wled-step-print' : ''}`}>
                {step === 'type' && (
                  <TypeStep
                    selected={s.led}
                    onPick={(l) => {
                      setS((cur) => withLed(cur, l));
                      go('amount');
                    }}
                  />
                )}
                {step === 'amount' && <AmountStep {...props} />}
                {step === 'color' && <ColorStep {...props} />}
                {step === 'supply' && <SupplyStep {...props} />}
                {step === 'injections' && <InjectionStep {...props} />}
              </div>
              {chosen && step !== 'type' && (
                <div className="d-flex flex-wrap gap-2 mt-4 d-print-none">
                  {next ? (
                    <button type="button" className="btn btn-primary" onClick={() => go(next)} data-testid="next">
                      {next === 'injections'
                        ? t('steps.toInjections', { count: r.injectionCount })
                        : t('steps.next', { step: t(`steps.${next}`) })}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary d-lg-none" onClick={toResults}>
                      {t('steps.toResults')}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className={step === 'type' ? 'd-none' : 'col-12 col-lg-5'}>
              <div className="wled-sticky">
                {chosen ? (
                  <Results
                    r={r}
                    color={s.color}
                    noEnd={s.noEndInjection}
                    onPlanInjections={() => go('injections')}
                    shareUrl={shareUrl}
                    hideDiagram={step === 'injections' && r.injectionPlanning}
                  />
                ) : (
                  <section id="results" className="wled-results wled-results-empty" aria-labelledby="h-results">
                    <h2 id="h-results" className="h5">
                      {t('results.title')}
                    </h2>
                    <p className="text-body-secondary mb-0">{t('results.pickType')}</p>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}
        {chosen && (
          <button type="button" className="wled-bar d-lg-none d-print-none" onClick={toResults} data-testid="result-bar">
            <span>
              <strong>{fmtW(r.power, lang)}</strong> · {fmtA(r.current, lang)}
            </span>
            <span>
              {r.supply.ok ? fmtMm2(r.supply.wire.mm2, lang) : '–'} · {r.supply.fuse ? `${fmt(r.supply.fuse.rating, lang, 1, 0)} A` : '–'}
              {r.injectionCount > 1 ? ` · ${t('bar.injections', { count: r.injectionCount })}` : ''}
            </span>
            <span className="wled-bar-go">{t('bar.details')}</span>
          </button>
        )}
      </main>
      <AppFooter
        site={site}
        extraLinks={[
          { label: t('app.examples'), url: `${import.meta.env.BASE_URL}${lang === 'de' ? 'examples_de.html' : 'examples_en.html'}` },
        ]}
      />
    </>
  );
}

/** guided or compact view (CAL-33); the choice is remembered in the browser and carried in the link */
function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const { t } = useTranslation();
  return (
    <div className="btn-group btn-group-sm d-print-none" role="group" aria-label={t('view.label')}>
      {(['guided', 'compact'] as const).map((v) => (
        <button
          key={v}
          type="button"
          className={`btn ${view === v ? 'btn-primary' : 'btn-outline-secondary'}`}
          aria-pressed={view === v}
          data-view={v}
          onClick={() => onChange(v)}
        >
          {t(`view.${v}`)}
        </button>
      ))}
    </div>
  );
}
