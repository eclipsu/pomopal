"use client";

/** Settings heading font (Outfit) and body font (Inter), both self-hosted in app/layout.js. */
export const HEADING_FONT = { fontFamily: "var(--font-outfit), system-ui, sans-serif" };
export const BODY_FONT = { fontFamily: "var(--font-inter), system-ui, sans-serif" };

/** The same switch the rest of Settings uses (Show end time, Hide footer). */
export function Switch({ on }) {
  return (
    <span
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
        on ? "bg-blue-500" : "bg-gray-300"
      }`}
      aria-hidden
    >
      <span
        className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
          on ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </span>
  );
}

/** Section heading shared by every settings block. */
export function SettingsHeading({ children }) {
  return <h2 className="mb-1 text-sm font-semibold text-gray-800">{children}</h2>;
}

/**
 * A titled list of on/off rows. Each item: { key, title, hint?, badge? }.
 * The whole row is the switch, so it's an easy target on phones.
 */
export default function ToggleGrid({ title, description, items, values, onToggle, isDisabled }) {
  return (
    <section className="mt-5" style={BODY_FONT}>
      <div className="mb-4 h-px w-full bg-gray-200" />
      {title ? <SettingsHeading>{title}</SettingsHeading> : null}
      {description ? <p className="mb-1 text-xs text-gray-400">{description}</p> : null}
      <ul className="divide-y divide-gray-100">
        {items.map(({ key, title: label, hint, badge }) => {
          const on = Boolean(values[key]);
          const disabled = Boolean(isDisabled?.(key));
          return (
            <li key={key}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={hint ? `${label}: ${hint}` : label}
                disabled={disabled}
                onClick={() => onToggle(key)}
                className="flex w-full items-center justify-between gap-4 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="min-w-0">
                  <span className="block text-sm text-gray-800">{label}</span>
                  {hint || badge ? (
                    <span className="block text-xs leading-snug text-gray-400">
                      {hint}
                      {hint && badge ? " · " : null}
                      {badge}
                    </span>
                  ) : null}
                </span>
                <Switch on={on} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
