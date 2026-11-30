"use client";

/** Settings heading font (Outfit) and body font (Inter), both self-hosted in app/layout.js. */
export const HEADING_FONT = { fontFamily: "var(--font-outfit), system-ui, sans-serif" };
export const BODY_FONT = { fontFamily: "var(--font-inter), system-ui, sans-serif" };

/**
 * A titled grid of on/off tiles. Each item: { key, title, hint?, badge?, icon? }.
 * The whole tile is the switch, so it's an easy target on phones.
 */
export default function ToggleGrid({ title, items, values, onToggle, isDisabled, columns = 2 }) {
  return (
    <section className="mt-5" style={BODY_FONT}>
      <div className="mb-4 h-px w-full bg-gray-200" />
      <h2
        className="mb-3 text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-gray-400"
        style={HEADING_FONT}
      >
        {title}
      </h2>
      <div className={`grid grid-cols-1 gap-2 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
        {items.map(({ key, title: label, hint, badge, icon: Icon }) => {
          const on = Boolean(values[key]);
          const disabled = Boolean(isDisabled?.(key));
          return (
            <button
              key={key}
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={hint ? `${label}: ${hint}` : label}
              disabled={disabled}
              onClick={() => onToggle(key)}
              className={`group flex min-h-[4.25rem] items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                on
                  ? "border-blue-200 bg-blue-50/70 hover:border-blue-300"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {Icon ? (
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    on ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
                  }`}
                  aria-hidden
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-[0.9rem] font-medium leading-snug ${
                    on ? "text-gray-900" : "text-gray-700"
                  }`}
                  style={HEADING_FONT}
                >
                  {label}
                </span>
                {hint ? (
                  <span className="mt-0.5 block text-xs leading-snug text-gray-500">{hint}</span>
                ) : null}
                {badge ? (
                  <span className="mt-1.5 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wide text-gray-500">
                    {badge}
                  </span>
                ) : null}
              </span>
              <span
                className={`relative mt-1 h-4 w-7 shrink-0 rounded-full transition-colors ${
                  on ? "bg-blue-500" : "bg-gray-300"
                }`}
                aria-hidden
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform ${
                    on ? "translate-x-3" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
