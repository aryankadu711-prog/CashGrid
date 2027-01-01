import { toInput } from '../lib/waitingOrders.js';

// An input for a price in rupees, with buttons that fill in a price a few percent away.
// basePaise is the price the percentages start from, and steps are fractions such as -0.05.
export function PriceField({ id, label, value, onChange, basePaise, steps }) {
  return (
    <div>
      <label htmlFor={id} className="block font-medium">{label}</label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 block w-full rounded-lg border border-field px-3 py-2.5 tabular-nums focus:outline-2 focus:outline-offset-1 focus:outline-link"
      />
      <div role="group" aria-label={`Quick choices: ${label}`} className="mt-2 flex gap-1.5">
        {steps.map((step) => (
          <button
            key={step}
            type="button"
            onClick={() => onChange(toInput(Math.round(basePaise * (1 + step))))}
            className="rounded-full border border-line px-3 py-1 text-sm font-medium tabular-nums outline-offset-2 outline-link hover:bg-soft"
          >
            {step > 0 ? '+' : '−'}{Math.abs(step * 100)}%
          </button>
        ))}
      </div>
    </div>
  );
}
