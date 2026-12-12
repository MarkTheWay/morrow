import { useId, useMemo, useState } from "react";
import { useMorrow } from "../state/store";
import { replacements } from "../lib/replacements";
import { RoutinePreview } from "./RoutinePreview";

type Props = {
  label: string;
  habit: string;
  quote: string;
  match: string;
  action: string;
  buttonId: string;
  onChoose: (value: string) => void;
};

export function ReplacementPicker({ label, habit, quote, match, action, buttonId, onChoose }: Props) {
  const { data } = useMorrow();
  const name = useId();
  const choices = useMemo(
    () => replacements({ habit, label, quote, match }, data.observations),
    [habit, label, quote, match, data.observations],
  );
  const [selected, select] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  if (!choices.length) return null;
  const current = selected === "" || choices.some(item => item.text === selected) ? selected : choices[0].text;
  const value = current || custom.trim();
  return (
    <fieldset className="replacement-picker">
      <legend>Choose a replacement</legend>
      {choices.map(({ text, familiar }) => (
        <label key={text}>
          <input type="radio" name={name} checked={current === text} onChange={() => select(text)} />
          <span className="habit-row__idea-text">{text}
            {familiar > 0 && <small>From your saved habits</small>}
          </span>
        </label>
      ))}
      <label>
        <input type="radio" name={name} checked={current === ""} onChange={() => select("")} />
        Write my own
      </label>
      {current === "" && (
        <input className="input" aria-label={"My replacement for " + label} maxLength={80}
          placeholder="What would you like to do?" value={custom} onChange={e => setCustom(e.target.value)} />
      )}
      {value && (
        <details className="routine-details">
          <summary>Compare both routines</summary>
          <RoutinePreview habit={label} replacement={value} />
        </details>
      )}
      <button className="btn btn--primary btn--sm" id={buttonId} type="button"
        aria-label={action + ": " + label} disabled={!value} onClick={() => onChoose(value)}>
        {action}
      </button>
    </fieldset>
  );
}
