import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { pick, type Lang } from '../../shared';
import { LEDS, ledById, type LedType } from '../../core/data';
import { StripThumb } from './StripThumb';

const channelLabel = (l: LedType) => (l.channels === 'rgbcct' ? 'RGB+CCT' : l.channels.toUpperCase());
const VOLTAGES = [...new Set(LEDS.map((l) => l.voltage))].sort((a, b) => a - b);

/**
 * LED type for the compact view (CAL-33): a select-like button that opens a searchable list grouped by
 * voltage, every entry with the same small drawing as the type cards. Keyboard: arrows, Home/End,
 * Enter to choose, Escape to close (ARIA combobox with listbox).
 */
export function TypePicker({ selected, onPick, labelId }: { selected: string | null; onPick: (l: LedType) => void; labelId: string }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const current = selected ? ledById.get(selected) : undefined;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // a plain number means the voltage or part of the type name ("24", "2815"), not a density in the description
  const matches = (l: LedType, w: string) =>
    /^\d+v?$/.test(w)
      ? String(l.voltage) === w.replace('v', '') || l.name.toLowerCase().includes(w)
      : `${l.name} ${l.voltage}v ${channelLabel(l)} ${pick(l.description, lang)}`.toLowerCase().includes(w);
  const groups = VOLTAGES.map((v) => ({ v, items: LEDS.filter((l) => l.voltage === v && words.every((w) => matches(l, w))) })).filter(
    (g) => g.items.length > 0,
  );
  const flat = groups.flatMap((g) => g.items);
  const optionId = (l: LedType) => `${id}-o-${l.id}`;

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const close = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const l = flat[active];
    if (l) document.getElementById(optionId(l))?.scrollIntoView({ block: 'nearest' });
  });

  const show = () => {
    setQuery('');
    setActive(
      Math.max(
        0,
        LEDS.findIndex((l) => l.id === selected),
      ),
    );
    setOpen(true);
  };
  const choose = (l: LedType) => {
    onPick(l);
    setOpen(false);
    trigger.current?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const last = flat.length - 1;
    if (e.key === 'ArrowDown') setActive((a) => Math.min(last, a + 1));
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(0, a - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(last);
    else if (e.key === 'Enter' && flat[active]) choose(flat[active]);
    else if (e.key === 'Escape') {
      setOpen(false);
      trigger.current?.focus();
    } else return;
    e.preventDefault();
  };

  return (
    <div className="wled-tp" ref={root}>
      <button
        ref={trigger}
        id={`${id}-btn`}
        type="button"
        className="form-select form-select-sm wled-tp-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-btn`}
        data-testid="type-picker"
        onClick={() => (open ? setOpen(false) : show())}
      >
        {current ? (
          <>
            <span className="wled-tp-thumb" aria-hidden="true">
              <StripThumb led={current} className="wled-tp-svg" />
            </span>
            <span className="text-truncate">
              {current.name} · {current.voltage} V · {channelLabel(current)}
            </span>
          </>
        ) : (
          <span className="text-body-secondary">{t('compact.pickType')}</span>
        )}
      </button>
      {open && (
        <div className="wled-tp-panel">
          <input
            ref={input}
            className="form-control form-control-sm"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={flat[active] ? optionId(flat[active]) : undefined}
            aria-label={t('compact.searchType')}
            placeholder={t('compact.searchType')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
          />
          <div id={`${id}-list`} role="listbox" aria-label={t('steps.type')} className="wled-tp-list">
            {groups.map((g) => (
              <div key={g.v} role="group" aria-label={`${g.v} V`}>
                <div className="wled-tp-group" aria-hidden="true">
                  {g.v} V
                </div>
                {g.items.map((l) => {
                  const i = flat.indexOf(l);
                  return (
                    <div
                      key={l.id}
                      id={optionId(l)}
                      role="option"
                      aria-selected={l.id === selected}
                      className={`wled-tp-option${i === active ? ' active' : ''}`}
                      data-led-option={l.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => choose(l)}
                    >
                      <span className="wled-tp-thumb" aria-hidden="true">
                        <StripThumb led={l} className="wled-tp-svg" />
                      </span>
                      <span className="wled-tp-text">
                        <span className="fw-semibold">{l.name}</span>{' '}
                        <span className="text-body-secondary small">
                          {l.voltage} V · {channelLabel(l)}
                          {l.densities.length > 0 && ` · ${l.densities.map((d) => d.ledsPerM).join('/')} ${t('units.perM')}`}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
            {flat.length === 0 && <div className="small text-body-secondary p-2">{t('type.none')}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
