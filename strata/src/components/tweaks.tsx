// Slimmed tweaks panel — local UI preferences only (accent, density, view mode,
// momentum, mono). These are client-side prefs, persisted to localStorage and
// kept out of the goal data. The prototype's host-protocol/drag tooling is gone.
import { useCallback, useState, type ReactNode } from "react";
import "./tweaks.css";

export function useTweaks<T extends object>(
  defaults: T,
  storageKey: string
): [T, (key: keyof T, value: T[keyof T]) => void] {
  const [values, setValues] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return { ...defaults, ...JSON.parse(raw) };
    } catch {
      /* ignore malformed prefs */
    }
    return defaults;
  });
  const setTweak = useCallback(
    (key: keyof T, value: T[keyof T]) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          /* storage full / unavailable — keep in-memory value */
        }
        return next;
      });
    },
    [storageKey]
  );
  return [values, setTweak];
}

export function TweaksPanel({ title = "Tweaks", open, onClose, children }: { title?: string; open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="twk-panel">
      <div className="twk-hd">
        <b>{title}</b>
        <button className="twk-x" aria-label="Close tweaks" onClick={onClose}>✕</button>
      </div>
      <div className="twk-body">{children}</div>
    </div>
  );
}

export function TweakSection({ label }: { label: string }) {
  return <div className="twk-sect">{label}</div>;
}

interface TweakRadioProps {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}
export function TweakRadio({ label, value, options, onChange }: TweakRadioProps) {
  const idx = Math.max(0, options.indexOf(value));
  const n = options.length;
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      <div className="twk-seg" role="radiogroup">
        <div className="twk-seg-thumb" style={{ left: `calc(2px + ${idx} * (100% - 4px) / ${n})`, width: `calc((100% - 4px) / ${n})` }} />
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === value} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

interface TweakColorProps {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}
export function TweakColor({ label, value, options, onChange }: TweakColorProps) {
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      <div className="twk-chips" role="radiogroup">
        {options.map((color) => {
          const on = color === value;
          return (
            <button key={color} type="button" className="twk-chip" role="radio" aria-checked={on} data-on={on ? "1" : "0"}
              title={color} style={{ background: color }} onClick={() => onChange(color)}>
              {on && (
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" stroke="#fff" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TweakToggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="twk-row twk-row-h">
      <div className="twk-lbl"><span>{label}</span></div>
      <button type="button" className="twk-toggle" data-on={value ? "1" : "0"} role="switch" aria-checked={value} onClick={() => onChange(!value)}>
        <i />
      </button>
    </div>
  );
}

export function TweakButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="twk-btn" onClick={onClick}>{label}</button>;
}
