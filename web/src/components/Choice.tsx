type Option<T> = { value: T; label: string; hint?: string }
type Props<T> = { label: string; name: string; value: T; options: Option<T>[]; onChange: (value: T) => void; hint?: string; isLabelHidden?: boolean }

export function Choice<T extends string | number>({ label, name, value, options, onChange, hint, isLabelHidden }: Props<T>) {
  return (
    <fieldset className="choice" data-list={options.some((o) => o.hint) || undefined}>
      <legend className={isLabelHidden ? 'sr-only' : undefined}>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.label}{o.hint && <small>{o.hint}</small>}</span>
          </label>
        ))}
      </div>
      {hint && <p className="field-note">{hint}</p>}
    </fieldset>
  )
}
