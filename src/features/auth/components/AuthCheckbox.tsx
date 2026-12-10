import type { InputHTMLAttributes } from "react";

/**
 * How every sign-in / sign-up checkbox is drawn: an empty box, and when ticked the brand colour
 * with a white tick (an unticked and a ticked box must never look alike), plus a visible focus
 * ring for keyboard users. Shared so the sign-up and "Remember me" boxes cannot drift apart.
 */
export const AUTH_CHECKBOX_BOX_CLASS =
  "shrink-0 cursor-pointer appearance-none rounded-[4px] border border-sa-input bg-surface bg-center bg-no-repeat checked:border-terra checked:bg-terra checked:bg-[length:12px_12px] checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2016%2016%27%20fill=%27none%27%3E%3Cpath%20d=%27M3.5%208.5L6.5%2011.5L12.5%204.5%27%20stroke=%27%23fff%27%20stroke-width=%271.8%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27/%3E%3C/svg%3E')] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra";

type AuthCheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label: string;
};

export function AuthCheckbox({ label, id, ...props }: AuthCheckboxProps) {
  const fieldId = id ?? props.name;

  return (
    <label
      htmlFor={fieldId}
      className="flex cursor-pointer items-center gap-2 text-body-sm text-sa-secondary"
    >
      <input
        id={fieldId}
        type="checkbox"
        className={`size-[18px] ${AUTH_CHECKBOX_BOX_CLASS}`}
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
