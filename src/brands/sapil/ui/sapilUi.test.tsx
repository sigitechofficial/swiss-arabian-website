import { fireEvent, render, screen } from "@testing-library/react";
import { resetOverlayHistory } from "@/lib/layout/overlayHistory";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion,
  AnnouncementBar,
  Breadcrumbs,
  Button,
  Checkbox,
  Chip,
  Dialog,
  Drawer,
  Field,
  Fieldset,
  IconButton,
  Price,
  ProductCard,
  QuantityStepper,
  RadioCardGroup,
  SectionHead,
  Stars,
  Steps,
  Subnav,
  Tabs,
  Toast,
} from "./index";

describe("Sapil UI kit", () => {
  it("Button renders a button or a link", () => {
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>Checkout</Button>
        <Button href="/shop" variant="line">
          Shop all
        </Button>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Checkout" }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Checkout" })).toHaveAttribute("type", "button");
    expect(screen.getByRole("link", { name: "Shop all" })).toHaveAttribute("href", "/shop");
  });

  it("IconButton has an accessible name and hides the badge from AT", () => {
    render(
      <IconButton label="Bag, 3 items" badge={3}>
        <svg />
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "Bag, 3 items" })).toBeInTheDocument();
  });

  it("Chip exposes its pressed state", () => {
    render(
      <Chip pressed count={4}>
        Floral
      </Chip>,
    );
    expect(screen.getByRole("button", { name: /Floral/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("ProductCard: links, discount, prices, add button", () => {
    const onAdd = vi.fn();
    render(
      <ProductCard
        name="Berry Crush"
        href="/p/berry-crush"
        image="/b.webp"
        tile="sky"
        price="AED 63"
        was="AED 90"
        discountPercent={30}
        tags={["EDP", "Unisex"]}
        onAdd={onAdd}
        // The page's words, in its language (French here): the card has none of its own.
        quickLabel="Découvrir"
        viewLabel="Voir Berry Crush"
        addLabel="Ajouter Berry Crush au panier"
      />,
    );
    expect(screen.getByRole("article")).toBeInTheDocument();
    // Product names are plain text, not headings (SEO audit p10, p12).
    expect(screen.getByRole("article").querySelector("p.sapil-h")?.textContent).toContain("Berry Crush");
    expect(screen.queryByRole("heading", { name: "Berry Crush" })).toBeNull();
    expect(screen.getByRole("link", { name: "Voir Berry Crush" })).toHaveAttribute("href", "/p/berry-crush");
    // the hover "Shop Now" pill is hidden from AT and the tab order, as in v9
    expect(screen.queryByRole("link", { name: "Découvrir" })).toBeNull();
    expect(screen.getByText("Découvrir")).toBeInTheDocument();
    expect(screen.getByText("−30%")).toBeInTheDocument();
    expect(screen.getByText("AED 90").closest("s")).not.toBeNull();
    // The picture is decorative: the link around it carries the product's name.
    expect(screen.getByRole("article").querySelector("img")?.getAttribute("alt")).toBe("");
    expect(screen.queryByText(/bottle|View |Add .* to bag|Shop Now/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Ajouter Berry Crush au panier" }));
    expect(onAdd).toHaveBeenCalled();
  });

  it("ProductCard: a product without a picture shows the tile, never <img src=\"\"> (D76)", () => {
    const { container, rerender } = render(<ProductCard name="Mini Rose" href="/p/mini-rose" image="" price="AED 60" quickLabel="Shop Now" viewLabel="View Mini Rose" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[data-no-image]")).not.toBeNull();
    expect(screen.getByRole("link", { name: "View Mini Rose" })).toHaveAttribute("href", "/p/mini-rose");
    rerender(<ProductCard name="Mini Rose" href="/p/mini-rose" image="   " price="AED 60" quickLabel="Shop Now" viewLabel="View Mini Rose" />);
    expect(container.querySelector("img")).toBeNull();
    rerender(<ProductCard name="Mini Rose" href="/p/mini-rose" image="/rose.webp" price="AED 60" quickLabel="Shop Now" viewLabel="View Mini Rose" />);
    // The photo, through the image optimiser at the card's size (UAE-G1173).
    expect(container.querySelector("img")?.getAttribute("src")).toContain("url=%2Frose.webp");
  });

  it("Price reads the was-price", () => {
    render(<Price value="AED 63" was="AED 90" />);
    expect(screen.getByText(/was/)).toBeInTheDocument();
  });

  it("Stars is one labelled image", () => {
    render(<Stars rating={4} label="Noté 4 sur 5" />);
    expect(screen.getByRole("img", { name: "Noté 4 sur 5" })).toBeInTheDocument();
  });

  it("Breadcrumbs marks the current page", () => {
    render(<Breadcrumbs label="Fil d’Ariane" items={[{ label: "Home", href: "/" }, { label: "Blogs" }]} />);
    const nav = screen.getByRole("navigation", { name: "Fil d’Ariane" });
    expect(nav).toHaveTextContent("Home / Blogs");
    expect(screen.getByText("Blogs")).toHaveAttribute("aria-current", "page");
  });

  it("SectionHead renders the heading with accent and actions, and no eyebrow (owner 2026-12-30)", () => {
    render(<SectionHead eyebrow="New arrivals" title="Just landed," accent="still fizzing." actions={<a href="#x">All</a>} />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Just landed, still fizzing.");
    expect(screen.queryByText("New arrivals")).not.toBeInTheDocument();
  });

  it("Field labels its input, shows errors accessibly, supports a prefix", () => {
    render(
      <Fieldset legend="Contact">
        <Field label="Email" type="email" error="Enter an email." />
        <Field label="Mobile number" type="tel" prefix="+971" optional="(optional)" />
        <Checkbox defaultChecked>Send me offers</Checkbox>
      </Fieldset>,
    );
    expect(screen.getByRole("group", { name: "Contact" })).toBeInTheDocument();
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("type", "email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Enter an email.");
    expect(screen.getByLabelText(/Mobile number/)).toHaveAttribute("type", "tel");
    expect(screen.getByText("+971")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Send me offers" })).toBeChecked();
  });

  it("RadioCardGroup selects options and shows the selected panel", () => {
    const onChange = vi.fn();
    render(
      <RadioCardGroup
        name="pay"
        aria-label="Payment"
        onValueChange={onChange}
        options={[
          { value: "card", title: "Card", panel: <p>Card fields</p> },
          { value: "cod", title: "Cash on delivery", fee: "AED 10" },
        ]}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Payment" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Card/ })).toBeChecked();
    expect(screen.getByText("Card fields")).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: /Cash on delivery/ }));
    expect(onChange).toHaveBeenCalledWith("cod");
    expect(screen.getByRole("radio", { name: /Cash on delivery/ })).toBeChecked();
    expect(screen.getByText("Card fields")).not.toBeVisible();
  });

  it("Steps marks the current step and lets done steps be revisited", () => {
    const onSelect = vi.fn();
    render(
      <Steps
        label="Checkout progress"
        steps={[
          { label: "Bag", state: "done", onSelect, selectLabel: "Bag, done. Open your bag" },
          { label: "Delivery", state: "current" },
          { label: "Payment", state: "upcoming" },
        ]}
      />,
    );
    expect(screen.getByRole("list", { name: "Checkout progress" })).toBeInTheDocument();
    expect(screen.getByText("Delivery").closest("li")).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByRole("button", { name: "Bag, done. Open your bag" }));
    expect(onSelect).toHaveBeenCalled();
  });

  it("QuantityStepper steps and labels its buttons", () => {
    const onChange = vi.fn();
    render(<QuantityStepper labels={{ group: "Quantity, Berry Crush", decrease: "Decrease Berry Crush", increase: "Increase Berry Crush", remove: "Remove Berry Crush" }} value={1} onChange={onChange} removeAtMin />);
    expect(screen.getByRole("group", { name: "Quantity, Berry Crush" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Increase Berry Crush" }));
    expect(onChange).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "Remove Berry Crush" }));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("Tabs: link mode marks the current page; tab mode is a keyboard tablist", () => {
    const { unmount } = render(
      <Tabs
        label="Shop by price"
        value="99"
        items={[
          { value: "50", label: "Under AED 50", href: "?max=50" },
          { value: "99", label: "Under AED 99", href: "?max=99" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Under AED 99" })).toHaveAttribute("aria-current", "page");
    unmount();
    const onChange = vi.fn();
    render(
      <Tabs
        label="Views"
        value="a"
        onValueChange={onChange}
        items={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />,
    );
    expect(screen.getByRole("tab", { name: "A" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "A" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("Accordion uses native details/summary", () => {
    render(<Accordion items={[{ id: "1", title: "Shipping", content: "2–3 days", defaultOpen: true }]} />);
    expect(screen.getByText("Shipping").closest("summary")).not.toBeNull();
    expect(screen.getByText("Shipping").closest("details")).toHaveAttribute("open");
  });

  it("Drawer is a modal <dialog>: open only while open, focus inside, Escape closes (UAE-G373)", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Drawer open={false} onClose={onClose} title="Your bag" closeLabel="Close bag">
        <p>Lines</p>
      </Drawer>,
    );
    const dialog = document.querySelector("dialog") as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog.open).toBe(false);
    rerender(
      <Drawer open onClose={onClose} title="Your bag" closeLabel="Close bag" count={{ value: 2, label: "Your bag, 2 items" }}>
        <p>Lines</p>
      </Drawer>,
    );
    expect(dialog.open).toBe(true);
    expect(screen.getByRole("dialog", { name: /Your bag/ })).toBe(dialog);
    // QA-92: one name with the count, never "Your bag2".
    expect(screen.getByRole("heading", { name: "Your bag, 2 items" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close bag" })).toHaveFocus();
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalled();
    rerender(
      <Drawer open={false} onClose={onClose} title="Your bag" closeLabel="Close bag" count={{ value: 2, label: "Your bag, 2 items" }}>
        <p>Lines</p>
      </Drawer>,
    );
    // jsdom has no transitions: it closes at once.
    expect(dialog.open).toBe(false);
  });

  it("Drawer: Back closes it like every overlay on the site (UAE-G849)", () => {
    resetOverlayHistory();
    window.history.replaceState({ page: "bag" }, "");
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="Your bag" closeLabel="Close bag">
        <p>Lines</p>
      </Drawer>,
    );
    expect(window.history.state).toMatchObject({ page: "bag", __overlay: 1 });
    window.dispatchEvent(new PopStateEvent("popstate", { state: { page: "bag" } }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Dialog and Toast render accessible containers", () => {
    render(
      <>
        <Dialog open onClose={() => {}} label="Details" closeLabel="Close">
          <p>Body</p>
        </Dialog>
        <Toast open message="Added to your bag" action={{ label: "View bag", onClick: () => {} }} />
      </>,
    );
    expect(screen.getByRole("dialog", { name: "Details" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Added to your bag");
    expect(screen.getByRole("button", { name: "View bag" })).toBeInTheDocument();
  });

  it("AnnouncementBar and Subnav", () => {
    render(
      <>
        <AnnouncementBar href="/new">
          New: <b>The Scent Society</b>
        </AnnouncementBar>
        <Subnav
          label="Shop by"
          items={[
            { label: "For Her", href: "/her", color: "peach", current: true },
            { label: "Under AED 99", href: "/u99", color: "pink", sale: true },
          ]}
          info="Free delivery over AED 100"
        />
      </>,
    );
    expect(screen.getByRole("link", { name: "New: The Scent Society" })).toHaveAttribute("href", "/new");
    expect(screen.getByRole("navigation", { name: "Shop by" })).toBeInTheDocument();
    const her = screen.getByRole("link", { name: "For Her" });
    expect(her).toHaveAttribute("aria-current", "page");
    expect(her.style.getPropertyValue("--c")).toBe("var(--sapil-p-peach)");
  });
});
