import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Number input that accepts "," and "." and only reports valid values; invalid text stays visible. */
export function NumberField(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  integer?: boolean;
  help?: React.ReactNode;
  invalidText: string;
  testId?: string;
  /** compact view (CAL-33): small label and input, explanation only behind an "i" button */
  compact?: boolean;
  hideLabel?: boolean;
  info?: React.ReactNode;
}) {
  const id = useId();
  const [infoOpen, setInfoOpen] = useState(false);
  const [text, setText] = useState(String(props.value));
  const parsed = Number(text.replace(',', '.'));
  const valid =
    text.trim() !== '' &&
    Number.isFinite(parsed) &&
    parsed >= props.min &&
    parsed <= props.max &&
    (!props.integer || Number.isInteger(parsed));
  // follow outside changes (example links, type switch) without fighting the user's typing
  const [seen, setSeen] = useState(props.value);
  if (seen !== props.value) {
    setSeen(props.value);
    if (Number(text.replace(',', '.')) !== props.value) setText(String(props.value));
  }
  return (
    <div>
      {props.hideLabel ? (
        <label htmlFor={id} className="visually-hidden">
          {props.label}
        </label>
      ) : (
        <div className="d-flex align-items-center gap-1">
          <label htmlFor={id} className={props.compact ? 'wled-c-label' : 'form-label fw-semibold mb-1'}>
            {props.label}
          </label>
          {props.info && <InfoButton label={props.label} open={infoOpen} onToggle={() => setInfoOpen(!infoOpen)} controls={`${id}-info`} />}
        </div>
      )}
      <div className={`input-group${props.compact ? ' input-group-sm' : ''}`}>
        <input
          id={id}
          className={`form-control${valid ? '' : ' is-invalid'}`}
          inputMode={props.integer ? 'numeric' : 'decimal'}
          value={text}
          data-testid={props.testId}
          aria-describedby={props.help ? `${id}-help` : undefined}
          aria-invalid={!valid}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value.replace(',', '.'));
            if (
              e.target.value.trim() !== '' &&
              Number.isFinite(n) &&
              n >= props.min &&
              n <= props.max &&
              (!props.integer || Number.isInteger(n))
            )
              props.onChange(n);
          }}
        />
        {props.unit && <span className="input-group-text">{props.unit}</span>}
        {!valid && <div className="invalid-feedback">{props.invalidText}</div>}
      </div>
      {props.help && (
        <div id={`${id}-help`} className="form-text">
          {props.help}
        </div>
      )}
      {props.info && infoOpen && (
        <div id={`${id}-info`} className="form-text mt-1">
          {props.info}
        </div>
      )}
    </div>
  );
}

/** small "i" button that shows an explanation on demand (compact view, CAL-33) */
export function InfoButton({ label, open, onToggle, controls }: { label: string; open: boolean; onToggle: () => void; controls: string }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="wled-info"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      aria-label={t('compact.info', { label })}
      onClick={onToggle}
    >
      i
    </button>
  );
}

/** label (with optional "i" explanation) above any compact control; `id` is the control's id */
export function CompactField({
  id,
  label,
  info,
  children,
}: {
  id: string;
  label: string;
  info?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="d-flex align-items-center gap-1">
        <label htmlFor={id} className="wled-c-label">
          {label}
        </label>
        {info && <InfoButton label={label} open={open} onToggle={() => setOpen(!open)} controls={`${id}-info`} />}
      </div>
      {children}
      {info && open && (
        <div id={`${id}-info`} className="form-text mt-1">
          {info}
        </div>
      )}
    </div>
  );
}

/** Row of toggle buttons for a small set of choices (segmented control). */
export function Segmented<T extends string | number>(props: {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode; disabled?: boolean }[];
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <div id={id} className={props.hideLabel ? 'visually-hidden' : 'form-label fw-semibold mb-1'}>
        {props.label}
      </div>
      <div className="d-flex flex-wrap gap-1" role="group" aria-labelledby={id}>
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={`btn ${props.value === o.value ? 'btn-primary' : 'btn-outline-secondary'}`}
            aria-pressed={props.value === o.value}
            disabled={o.disabled}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
