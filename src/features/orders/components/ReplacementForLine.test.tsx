import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { linkSlots } from "@/lib/i18n/TextWithLinks";
import { ReplacementForLine } from "./ReplacementForLine";

afterEach(cleanup);

const replacementFor = { orderId: "o-1", orderNumber: "SAUAE10001" };
const text = `This is the replacement for your order ${linkSlots(["order"]).order}.`;

describe("ReplacementForLine", () => {
  it("names the order, and links it for a signed-in customer", () => {
    render(<ReplacementForLine replacementFor={replacementFor} text={text} linked />);
    expect(screen.getByTestId("replacement-for")).toHaveTextContent(
      "This is the replacement for your order SAUAE10001.",
    );
    expect(screen.getByRole("link", { name: "SAUAE10001" })).toHaveAttribute(
      "href",
      expect.stringContaining("/account/orders/o-1"),
    );
  });

  it("gives a guest the number without a link", () => {
    render(<ReplacementForLine replacementFor={replacementFor} text={text} />);
    expect(screen.getByTestId("replacement-for")).toHaveTextContent("SAUAE10001");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("is left out for any other order, also while an older server answers", () => {
    const { container } = render(
      <>
        <ReplacementForLine replacementFor={null} text={text} />
        <ReplacementForLine replacementFor={undefined} text={text} />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
