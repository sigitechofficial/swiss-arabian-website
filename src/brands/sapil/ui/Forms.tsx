"use client";

import { TabbyLogo } from "@/components/payments/TabbyLogo";
import {
  useId,
  useState,
  type FieldsetHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from "react";
import { cx } from "./shared";
import { Select, type SelectOption } from "@/components/ui/select/Select";
import { Combobox, type ComboboxOption } from "@/components/ui/select/Combobox";

/** v9 `.co fieldset` + `legend`: white rounded form card. */
export function Fieldset({
  legend,
  children,
  className,
  ...rest
}: FieldsetHTMLAttributes<HTMLFieldSetElement> & { legend: ReactNode }) {
  return (
    <fieldset
      {...rest}
      className={cx(
        "border-0 bg-sapil-white rounded-[24px] pt-[24px] px-[24px] pb-[26px] max-900:py-[20px] max-900:px-[16px] max-900:rounded-[20px]",
        className,
      )}
    >
      <legend className="float-start w-full font-sapil-sans font-[500] text-[18px] leading-[1.2] mb-[18px]">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

/** v9 `.fgrid`: two-column field grid, one column at ≤900px. */
export function FieldGrid({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cx("grid grid-cols-[repeat(2,minmax(0,1fr))] gap-y-[14px] gap-x-[16px] clear-both max-900:grid-cols-[minmax(0,1fr)]", className)}
    />
  );
}

/**
 * Field size settings a page may set for its own fields (the checkout sets Swiss Arabian's, owner
 * 2026-12-31): `--sapil-field-h` height, `--sapil-field-r` corners, `--sapil-label-*` the label.
 */
const CONTROL =
  "h-[var(--sapil-field-h,44px)] border bg-sapil-card px-[14px] font-sapil-sans font-[400] text-[14px] leading-[normal] text-sapil-ink placeholder:text-[#757575] w-full [transition:border-color_.18s,box-shadow_.18s] focus:outline-none focus:border-sapil-accent focus:shadow-[0_0_0_3px_var(--sapil-accent-soft)]";

type FieldShell = {
  label: ReactNode;
  /** translated optional mark shown after the label, e.g. t("account.optional") */
  optional?: string;
  /** error message; shows it and marks the control invalid (v9 `.fld.err`) */
  error?: ReactNode;
  /** hint under the control, read with it by screen readers */
  help?: ReactNode;
  /** spans both grid columns (v9 `.fld.wide`) */
  wide?: boolean;
  className?: string;
};

/** v9 `.fld` input look for a control built elsewhere (e.g. an address autocomplete). */
export function fieldControlClass(invalid?: boolean): string {
  return cx(CONTROL, "rounded-[var(--sapil-field-r,14px)]", invalid ? "border-sapil-sale" : "border-sapil-line-2");
}

/** The control's `aria-describedby`: its hint, its error, then any ids the caller gave. */
export function fieldDescribedBy(id: string, help: ReactNode, error: ReactNode, own?: string): string | undefined {
  return [help ? `${id}-help` : null, error ? `${id}-err` : null, own].filter(Boolean).join(" ") || undefined;
}

/** v9 `.fld` shell (label, optional mark, hint, error line) around any control whose id is `id`. */
export function FieldFrame(props: FieldShell & { id: string; errorId: string; children: ReactNode }) {
  return <Shell {...props} />;
}

function Shell({
  id,
  label,
  optional,
  error,
  help,
  errorId,
  wide,
  className,
  children,
}: FieldShell & { id: string; errorId: string; children: ReactNode }) {
  return (
    <div className={cx("flex flex-col gap-[var(--sapil-label-gap,6px)] text-[length:var(--sapil-label-size,14px)] font-[var(--sapil-label-weight,500)] text-[color:var(--sapil-label-color,inherit)]", wide && "col-span-full", className)}>
      <label id={`${id}-label`} htmlFor={id}>
        {label}
        {optional && (
          <>
            {" "}
            <small className="font-[400] [font-size:smaller] text-sapil-muted">
              {optional}
            </small>
          </>
        )}
      </label>
      {children}
      {help && (
        <small id={`${id}-help`} className="block font-[400] text-[13px] text-sapil-ink-2">
          {help}
        </small>
      )}
      {error && (
        <em id={errorId} className="block not-italic text-[13px] text-sapil-sale">
          {error}
        </em>
      )}
    </div>
  );
}

export type FieldProps = FieldShell &
  Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "prefix"> & {
    type?: "text" | "email" | "tel" | "number" | "password" | "search" | "date";
    /** fixed prefix box, e.g. "+971" (v9 `.phone b`) */
    prefix?: ReactNode;
    /** a control inside the box at its end (e.g. a show-password eye); the text keeps clear of it */
    end?: ReactNode;
    inputClassName?: string;
    /** the input element (React 19 ref prop; react-hook-form `register` passes one) */
    ref?: Ref<HTMLInputElement>;
  };

/** v9 `.fld`: label above a 50px input; optional prefix (`.phone`) and error line. */
export function Field({ label, optional, error, help, wide, className, prefix, end, inputClassName, id, type = "text", ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const errorId = `${fid}-err`;
  const control = (
    <input
      {...input}
      id={fid}
      type={type}
      aria-invalid={error ? true : undefined}
      aria-describedby={fieldDescribedBy(fid, help, error, input["aria-describedby"])}
      className={cx(
        CONTROL,
        error ? "border-sapil-sale" : "border-sapil-line-2",
        prefix ? "rounded-e-[var(--sapil-field-r,14px)] rounded-s-none" : "rounded-[var(--sapil-field-r,14px)]",
        // iPhone Safari draws its own date control, which ignores the field's width and height
        // (squeezed, date centred): its drawing off, full width, the date at the start (owner, 2026-12-21).
        type === "date" && "block w-full min-w-0 appearance-none [-webkit-appearance:none] text-start [&::-webkit-date-and-time-value]:min-h-[1.5em] [&::-webkit-date-and-time-value]:text-start",
        end ? "pe-[48px]" : null,
        inputClassName,
      )}
    />
  );
  return (
    <Shell id={fid} errorId={errorId} label={label} optional={optional} error={error} help={help} wide={wide} className={className}>
      {prefix ? (
        <span className="flex items-stretch">
          <b className="grid place-items-center px-[12px] border border-sapil-line-2 border-e-0 rounded-s-[var(--sapil-field-r,14px)] bg-sapil-sand text-[14px] font-[500]">
            {prefix}
          </b>
          {control}
        </span>
      ) : end ? (
        <span className="relative block">
          {control}
          <span className="absolute inset-y-0 end-0 flex items-center pe-[4px]">{end}</span>
        </span>
      ) : (
        control
      )}
    </Shell>
  );
}

export type TextAreaFieldProps = FieldShell &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & {
    /** the textarea element (React 19 ref prop; react-hook-form `register` passes one) */
    ref?: Ref<HTMLTextAreaElement>;
  };

/** v9 `.fld` for several lines of text: same shell and border as Field. */
export function TextAreaField({ label, optional, error, help, wide, className, id, rows = 3, ...area }: TextAreaFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const errorId = `${fid}-err`;
  return (
    <Shell id={fid} errorId={errorId} label={label} optional={optional} error={error} help={help} wide={wide} className={className}>
      <textarea
        {...area}
        id={fid}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescribedBy(fid, help, error, area["aria-describedby"])}
        className={cx(CONTROL, "h-auto py-[12px] rounded-[var(--sapil-field-r,14px)] resize-y", error ? "border-sapil-sale" : "border-sapil-line-2")}
      />
    </Shell>
  );
}

export type SelectFieldProps = FieldShell & {
  /** The field's name as text (the phone sheet's title); defaults to `label` when it is text. */
  title?: string;
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  /** With `searchable`, an option may carry search `keywords` and a `group` heading (Combobox). */
  options: Array<SelectOption & Pick<ComboboxOption, "keywords" | "group">>;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  disabled?: boolean;
  /** A long list (countries): a search box above it. */
  searchable?: boolean;
};

/** v9 `.fld select`: Sapil's field shell around the site's shared dropdown (U113), in Sapil's control look. */
export function SelectField({
  label,
  title,
  optional,
  error,
  help,
  wide,
  className,
  id,
  searchable = false,
  ...select
}: SelectFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const errorId = `${fid}-err`;
  const shared = {
    label: title ?? (typeof label === "string" ? label : ""),
    externalLabelId: `${fid}-label`,
    buttonId: fid,
    invalid: Boolean(error),
    describedBy: fieldDescribedBy(fid, help, error, undefined),
    triggerClassName: cx(
      CONTROL,
      "flex cursor-pointer items-center justify-between gap-2 rounded-[var(--sapil-field-r,14px)] text-start aria-expanded:border-sapil-accent",
      error ? "border-sapil-sale" : "border-sapil-line-2",
    ),
  };
  return (
    <Shell id={fid} errorId={errorId} label={label} optional={optional} error={error} help={help} wide={wide} className={className}>
      {searchable ? (
        <Combobox {...select} {...shared} />
      ) : (
        <Select {...select} {...shared} />
      )}
    </Shell>
  );
}

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  children: ReactNode;
  className?: string;
};

/** v9 `.check`: 18px native checkbox in blue with a label. */
export function Checkbox({ children, className, ...input }: CheckboxProps) {
  return (
    <label className={cx("flex items-center gap-[10px] mt-[16px] text-[14px] text-sapil-ink-2 cursor-pointer", className)}>
      <input {...input} type="checkbox" className="w-[18px] h-[18px] shrink-0 accent-sapil-accent" />
      <span>{children}</span>
    </label>
  );
}

export type RadioCardOption = {
  value: string;
  title: ReactNode;
  description?: ReactNode;
  /** right side: a fee (`.o-fee`) */
  fee?: ReactNode;
  /** right side: logos (`.o-logos`), e.g. <CardLogo kind="visa" /> */
  logos?: ReactNode;
  /** content shown under the option while it is selected (v9 `.pay-panel`) */
  panel?: ReactNode;
  disabled?: boolean;
};

export type RadioCardGroupProps = {
  name: string;
  options: RadioCardOption[];
  /** controlled value */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** accessible name when not inside a fieldset with a legend */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
};

/** v9 `.opts` / `.opt`: native radios styled as selectable cards. */
export function RadioCardGroup({
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  className,
  ...aria
}: RadioCardGroupProps) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value);
  const current = value ?? inner;
  return (
    <div role="radiogroup" {...aria} className={cx("flex flex-col gap-[10px] clear-both", className)}>
      {options.map((o) => (
        <RadioCardItem
          key={o.value}
          name={name}
          option={o}
          checked={current === o.value}
          onSelect={() => {
            if (value === undefined) setInner(o.value);
            onValueChange?.(o.value);
          }}
        />
      ))}
    </div>
  );
}

function RadioCardItem({
  name,
  option: o,
  checked,
  onSelect,
}: {
  name: string;
  option: RadioCardOption;
  checked: boolean;
  onSelect: () => void;
}) {
  // UAE-G1230: the choice is named by its title alone; its description and fee are read as its
  // description (as on Swiss Arabian). The label wraps them all, which made them part of the name.
  const uid = useId();
  const titleId = `${uid}-title`;
  const describedBy = [o.description ? `${uid}-desc` : null, o.fee !== undefined ? `${uid}-fee` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <>
      <label
        className={cx(
          "flex items-center gap-[14px] border rounded-[16px] py-[16px] px-[18px] cursor-pointer [transition:border-color_.18s,background_.18s]",
          checked ? "border-sapil-accent bg-sapil-accent-soft" : "border-sapil-line-2 hover:border-sapil-ink",
        )}
      >
        <input
          type="radio"
          name={name}
          value={o.value}
          checked={checked}
          disabled={o.disabled}
          onChange={onSelect}
          aria-labelledby={titleId}
          aria-describedby={describedBy || undefined}
          className="w-[20px] h-[20px] accent-sapil-accent flex-none"
        />
        <span className="flex-1 min-w-0">
          <b id={titleId} className="block text-[14px] font-[500]">{o.title}</b>
          {o.description && (
            <small id={`${uid}-desc`} className="block text-[13px] text-sapil-ink-2 mt-[2px]">
              {o.description}
            </small>
          )}
        </span>
        {o.fee !== undefined && (
          <span id={`${uid}-fee`} className="font-[500] tabular-nums">
            {o.fee}
          </span>
        )}
        {o.logos && (
          <span className="flex gap-[6px]" aria-hidden="true">
            {o.logos}
          </span>
        )}
      </label>
      {o.panel && (
        <div
          hidden={!checked}
          className="border border-sapil-line rounded-[16px] p-[18px] mt-[-4px] mb-[4px] bg-sapil-card"
        >
          {o.panel}
        </div>
      )}
    </>
  );
}

/** v9 `.cl`: small payment-brand marks shown on a radio card. Decorative. */
export function CardLogo({ kind }: { kind: "visa" | "mastercard" | "tabby" }) {
  const base =
    "grid place-items-center h-[26px] min-w-[40px] px-[6px] rounded-[6px] border not-italic text-[11px]";
  if (kind === "visa")
    return <i className={cx(base, "bg-sapil-white border-sapil-line font-[500] text-sapil-accent tracking-[.04em]")}>VISA</i>;
  // Tabby's official logo file, never redrawn (Tabby QA, Nov 2026).
  if (kind === "tabby") return <TabbyLogo className="h-[26px] w-auto" />;
  return (
    <i className={cx(base, "relative bg-sapil-white border-sapil-line font-[500]")}>
      <s className="absolute w-[14px] h-[14px] rounded-full top-[5px] left-[9px] bg-sapil-sale opacity-[.85]" />
      <s className="absolute w-[14px] h-[14px] rounded-full top-[5px] left-[17px] bg-sapil-star opacity-[.85]" />
    </i>
  );
}
