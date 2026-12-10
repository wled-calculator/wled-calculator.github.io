import { useTranslation } from 'react-i18next';
import { AppFooter, AppHeader, type Lang, pick, RainbowTitle } from '../shared';
import { calculate } from '../core/calc';
import { TABLES } from '../core/data';
import { FuseIcon } from '../app/components/Diagram';
import { DropBar } from '../app/components/Results';
import { fuseName } from '../app/labels';
import { fmt, fmtA, fmtM, fmtMm2, fmtW } from '../app/format';
import { site, titleColors } from '../app/site';
import { defaultState, queryToState, toCalcInput } from '../app/state';
import deSrc from '../../content/examples.de.md?raw';
import enSrc from '../../content/examples.en.md?raw';
import sizes from './imageSizes.json';
import { type Block, type Inline, parseMarkdown } from './markdown';

const EXAMPLE_PAGES: Record<'de' | 'en', string> = { de: 'examples_de.html', en: 'examples_en.html' };
const SOURCES = { de: deSrc, en: enSrc };

function Text({ inline }: { inline: Inline[] }) {
  return (
    <>
      {inline.map((x, i) =>
        x.kind === 'bold' ? (
          <strong key={i}>{x.text}</strong>
        ) : x.kind === 'link' ? (
          <a key={i} href={x.url}>
            {x.text}
          </a>
        ) : (
          <span key={i}>{x.text}</span>
        ),
      )}
    </>
  );
}

/** One calculation of an example, computed live with the calculator core (CAL-06). */
export function ExampleCalc({ query }: { query: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const s = queryToState(query, defaultState('eu'));
  const input = toCalcInput(s);
  const r = calculate(input);
  const sup = r.supply;
  const showInj = new URLSearchParams(query).has('inj') && r.injectionPlanning;
  const color = pick(TABLES.colors.find((c) => c.id === s.color)!.name, lang);
  return (
    <div className="card my-3 wled-example-calc" data-calc={query}>
      <div className="card-body">
        <p className="small text-body-secondary mb-2">
          {t('ex.inputs', {
            type: `${input.led.name} ${input.led.voltage} V`,
            leds: fmt(r.leds, lang, 0),
            color,
            wire: fmtM(r.wireCm, lang),
            drop: fmt(r.maxDropV, lang, 1),
          })}
        </p>
        <dl className="wled-dl mb-2">
          <dt>{t('results.power')}</dt>
          <dd>
            <strong>{fmtW(r.power, lang)}</strong> · {fmtA(r.current, lang)}
          </dd>
          <dt>{t('results.wire')}</dt>
          <dd>{sup.ok ? `${fmtMm2(sup.wire.mm2, lang)} (AWG ${sup.wire.awg})` : t('results.wireTooHigh')}</dd>
          <dt>{t('results.fuse')}</dt>
          <dd className="d-flex align-items-center gap-2">
            {sup.fuse ? (
              <>
                <FuseIcon index={sup.fuse.index} size={16} /> {fuseName(sup.fuse.index, lang)}
              </>
            ) : (
              t('results.fuseTooHigh')
            )}
          </dd>
          <dt>{t('results.drop')}</dt>
          <dd>{sup.ok ? <DropBar drop={sup.totalDrop} max={r.maxDropV} lang={lang} /> : '–'}</dd>
          <dt>{t('results.injections')}</dt>
          <dd>
            <strong>{r.injectionCount}</strong>
          </dd>
          <dt>{t('results.standby')}</dt>
          <dd>{fmt(r.standby, lang, 2)} W</dd>
        </dl>
        {showInj && (
          <div className="table-responsive" tabIndex={0} role="group" aria-label={t('steps.injections')}>
            <table className="table table-sm small mb-2">
              <thead>
                <tr>
                  <th scope="col">{t('steps.injections')}</th>
                  <th scope="col">{t('ex.length')}</th>
                  <th scope="col">{t('results.current')}</th>
                  <th scope="col">{t('inj.wire')}</th>
                  <th scope="col">{t('results.fuse')}</th>
                  <th scope="col">{t('inj.drop')}</th>
                </tr>
              </thead>
              <tbody>
                {r.injections.map((inj) => (
                  <tr key={inj.n} className={inj.dropTooHigh ? 'table-danger' : undefined}>
                    <th scope="row">
                      L{inj.n} · {t(`inj.pos.${inj.position}`)}
                    </th>
                    <td>{fmtM(inj.wireCm, lang)}</td>
                    <td>{fmtA(inj.current, lang)}</td>
                    <td>{fmtMm2(inj.wire.mm2, lang)}</td>
                    <td>{fmt(inj.fuse.rating, lang, 1, 0)} A</td>
                    <td>
                      {fmt(inj.totalDrop, lang, 2)} V{inj.dropTooHigh ? ' ⚠' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <a className="btn btn-sm btn-primary" href={`${import.meta.env.BASE_URL}?${query}&lang=${lang}`}>
          {t('ex.open')}
        </a>
      </div>
    </div>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'h1':
      return null;
    case 'h2':
      return (
        <h2 id={b.id} className="h4 mt-5">
          {b.text}
        </h2>
      );
    case 'p':
      return (
        <p>
          <Text inline={b.inline} />
        </p>
      );
    case 'note':
      return (
        <p className="alert alert-warning">
          <Text inline={b.inline} />
        </p>
      );
    case 'list':
      return (
        <ul>
          {b.items.map((it, i) => (
            <li key={i}>
              <Text inline={it} />
            </li>
          ))}
        </ul>
      );
    case 'image': {
      const size = (sizes as Record<string, { width: number; height: number }>)[b.name];
      return (
        <figure className="my-3">
          <img
            className="img-fluid border rounded wled-example-img"
            src={`${import.meta.env.BASE_URL}examples/${b.name}.webp`}
            alt={b.alt}
            width={size?.width}
            height={size?.height}
            loading="lazy"
          />
        </figure>
      );
    }
    case 'calc':
      return <ExampleCalc query={b.query} />;
  }
}

export function Examples({ lang }: { lang: 'de' | 'en' }) {
  const { t } = useTranslation();
  const blocks = parseMarkdown(SOURCES[lang]);
  const h1 = blocks.find((b) => b.kind === 'h1');
  const toc = blocks.filter((b): b is Extract<Block, { kind: 'h2' }> => b.kind === 'h2');
  return (
    <>
      <AppHeader
        site={site}
        onLanguageChange={(l) => location.assign(`${import.meta.env.BASE_URL}${EXAMPLE_PAGES[l === 'de' ? 'de' : 'en']}`)}
      />
      <main id="main" className="container pb-4 wled-examples">
        <RainbowTitle text={pick(site.title, lang)} colors={titleColors} as="p" />
        <h1 className="h3">{h1?.kind === 'h1' ? h1.text : ''}</h1>
        <p>
          <a href={`${import.meta.env.BASE_URL}?lang=${lang}`}>← {t('ex.back')}</a>
        </p>
        <nav aria-label={t('ex.toc')} className="mb-4">
          <h2 className="h6 text-uppercase text-body-secondary">{t('ex.toc')}</h2>
          <ol className="mb-0">
            {toc.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`}>{h.text}</a>
              </li>
            ))}
          </ol>
        </nav>
        {blocks.map((b, i) => (
          <BlockView key={i} b={b} />
        ))}
      </main>
      <AppFooter site={site} extraLinks={[{ label: t('ex.back'), url: `${import.meta.env.BASE_URL}?lang=${lang}` }]} />
    </>
  );
}
