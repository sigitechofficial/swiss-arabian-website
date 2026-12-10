import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AssistantPanelFrame } from "./AssistantPanelFrame";

function Panel() {
  return (
    <section>
      <h2 id="chat-title">Ask Swiss Arabian</h2>
      <textarea aria-label="Message" />
    </section>
  );
}

/** UAE-G882: on phones the chat covered 88% of the screen but the page behind stayed live. */
describe("AssistantPanelFrame", () => {
  it("on phones puts the panel in a modal dialog named by its title; a tap on the dimmed page closes it", () => {
    const onClose = vi.fn();
    const { container } = render(
      <AssistantPanelFrame modal onClose={onClose} labelledBy="chat-title">
        <Panel />
      </AssistantPanelFrame>,
    );
    const dialog = screen.getByRole("dialog", { name: "Ask Swiss Arabian" }) as HTMLDialogElement;
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.open).toBe(true);
    fireEvent.click(container.ownerDocument.querySelector("dialog > div[aria-hidden='true']")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("on wider screens leaves the panel as it is, with no dialog around it", () => {
    render(
      <AssistantPanelFrame modal={false} onClose={vi.fn()} labelledBy="chat-title">
        <Panel />
      </AssistantPanelFrame>,
    );
    expect(document.querySelector("dialog")).toBeNull();
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
  });
});
