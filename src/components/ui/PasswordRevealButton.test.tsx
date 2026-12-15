import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PasswordRevealButton } from "./PasswordRevealButton";

/**
 * The button carries exactly one position utility (UAE-QA 12 Dec BUG-004): with both `relative` and
 * `absolute` on it, the later rule in the stylesheet (`relative`) won and the eye dropped below the
 * change-password fields, on the start side.
 */
function positionClasses(el: HTMLElement) {
  return el.className.split(/\s+/).filter((c) => ["static", "relative", "absolute", "fixed", "sticky"].includes(c));
}

describe("PasswordRevealButton placement", () => {
  it("inline (default) is relative only", () => {
    render(<PasswordRevealButton shown={false} onToggle={() => {}} controls="pw" className="me-3 size-[18px]" />);
    expect(positionClasses(screen.getByRole("button"))).toEqual(["relative"]);
  });

  it("overlay sits at the input's end edge and is absolute only", () => {
    render(<PasswordRevealButton shown={false} onToggle={() => {}} controls="pw" placement="overlay" />);
    const button = screen.getByRole("button");
    expect(positionClasses(button)).toEqual(["absolute"]);
    expect(button.className).toContain("end-0");
    expect(button.className).toContain("inset-y-0");
  });
});
