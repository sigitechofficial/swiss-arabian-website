import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Combobox, comboboxMatches } from "./Combobox";
import { MultiSelect } from "./MultiSelect";

vi.mock("@/lib/i18n/useShopCopy", () => ({
  useShopCopy: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
}));

const countries = [
  { value: "AE", label: "United Arab Emirates", keywords: ["AE", "971", "+971"] },
  { value: "SA", label: "Saudi Arabia", keywords: ["SA", "966", "+966"] },
  { value: "PK", label: "Pakistan", keywords: ["PK", "92", "+92"] },
  { value: "CI", label: "Côte d’Ivoire", keywords: ["CI", "225"] },
];

describe("comboboxMatches", () => {
  it("matches word starts in the label or keywords, any order, ignoring case and accents", () => {
    expect(comboboxMatches(countries[0]!, "arab uni")).toBe(true);
    expect(comboboxMatches(countries[0]!, "+971")).toBe(true);
    expect(comboboxMatches(countries[2]!, "92")).toBe(true);
    expect(comboboxMatches(countries[3]!, "cote")).toBe(true);
    expect(comboboxMatches(countries[1]!, "rabia")).toBe(false);
  });
});

describe("Combobox (U114: dropdown with search)", () => {
  it("opens with the search focused, filters as you type, Enter chooses, focus returns", () => {
    const onChange = vi.fn();
    render(<Combobox label="Country" value="AE" options={countries} onChange={onChange} />);
    const trigger = screen.getByRole("combobox", { name: /Country/ });
    fireEvent.click(trigger);
    const search = screen.getByRole("combobox", { name: "ui.select.search" });
    expect(search).toHaveFocus();
    fireEvent.change(search, { target: { value: "+92" } });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Pakistan"]);
    fireEvent.keyDown(search, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("PK");
    expect(trigger).toHaveFocus();
  });

  it("says when nothing matches, and Escape closes without choosing", () => {
    const onChange = vi.fn();
    render(<Combobox label="Country" value="AE" options={countries} onChange={onChange} noMatch="No country found" />);
    fireEvent.click(screen.getByRole("combobox", { name: /Country/ }));
    const search = screen.getByRole("combobox", { name: "ui.select.search" });
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("No country found")).toBeInTheDocument();
    fireEvent.keyDown(search, { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("MultiSelect (U114: several choices)", () => {
  it("toggles options with Space and click, keeps the options' order, and Clear empties", () => {
    const onChange = vi.fn();
    const { rerender } = render(<MultiSelect label="Families" values={[]} options={countries} onChange={onChange} placeholder="Any" />);
    const trigger = screen.getByRole("combobox", { name: /Families/ });
    expect(trigger).toHaveTextContent("Any");
    fireEvent.click(trigger);
    const list = screen.getByRole("listbox");
    expect(list).toHaveAttribute("aria-multiselectable", "true");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: " " });
    expect(onChange).toHaveBeenLastCalledWith(["SA"]);

    rerender(<MultiSelect label="Families" values={["SA"]} options={countries} onChange={onChange} placeholder="Any" />);
    fireEvent.click(screen.getByRole("option", { name: "United Arab Emirates" }));
    expect(onChange).toHaveBeenLastCalledWith(["AE", "SA"]);

    rerender(<MultiSelect label="Families" values={["AE", "SA", "PK"]} options={countries} onChange={onChange} placeholder="Any" />);
    expect(screen.getByRole("combobox", { name: /Families/ })).toHaveTextContent('ui.select.selectedCount:{"count":3}');
    fireEvent.click(screen.getByRole("button", { name: "ui.select.clear" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
