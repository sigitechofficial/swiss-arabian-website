import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Select } from "./Select";

vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));

const options = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low", disabled: true },
];

function setup(value = "featured") {
  const onChange = vi.fn();
  render(<Select label="Sort by" value={value} options={options} onChange={onChange} variant="pill" />);
  return { onChange, button: screen.getByRole("combobox", { name: /Sort by/ }) };
}

describe("Select (U113: the site's one dropdown)", () => {
  it("is a combobox named by its label, showing its value, that opens a listbox with the value selected", () => {
    const { button } = setup();
    expect(button).toHaveAccessibleName("Sort by");
    expect(button).toHaveTextContent("Featured");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Featured" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("listbox")).toHaveFocus();
  });

  it("arrows skip disabled options, Enter chooses, focus returns to the button", () => {
    const { button, onChange } = setup();
    fireEvent.keyDown(button, { key: "ArrowDown" });
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "ArrowDown" }); // the disabled last option is skipped: wraps to Featured
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("newest");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(button).toHaveFocus();
  });

  it("typing a letter jumps to the next option starting with it; Escape closes without choosing", () => {
    const { button, onChange } = setup();
    fireEvent.click(button);
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "p" });
    expect(list.getAttribute("aria-activedescendant")).toMatch(/option-2$/);
    fireEvent.keyDown(list, { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
  });

  it("a click on a disabled option does nothing; choosing the current value doesn't report a change", () => {
    const { button, onChange } = setup();
    fireEvent.click(button);
    fireEvent.click(screen.getByRole("option", { name: "Price: High to Low" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("option", { name: "Featured" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("with a name, a hidden native select carries the value for forms and address autofill", () => {
    const onChange = vi.fn();
    const { container } = render(
      <Select label="Emirate" value="" placeholder="Select emirate" name="delEmirate" autoComplete="address-level1" required options={options} onChange={onChange} />,
    );
    const native = container.querySelector("select[name=delEmirate]") as HTMLSelectElement;
    expect(native).toHaveAttribute("autocomplete", "address-level1");
    expect(native).toHaveAttribute("aria-hidden", "true");
    fireEvent.change(native, { target: { value: "newest" } });
    expect(onChange).toHaveBeenCalledWith("newest");
    expect(screen.getByRole("combobox", { name: /Emirate/ })).toHaveTextContent("Select emirate");
  });
});
