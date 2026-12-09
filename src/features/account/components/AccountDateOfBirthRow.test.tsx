import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/useAuthStore";

const updateMe = vi.hoisted(() => vi.fn());
const fetchCustomerMe = vi.hoisted(() => vi.fn());
vi.mock("../hooks/useUpdateCustomerMe", () => ({
  useUpdateCustomerMe: () => ({ unwrap: updateMe, isPending: false }),
}));
vi.mock("@/features/auth/api/auth.service", () => ({ fetchCustomerMe }));
vi.mock("@/lib/i18n/useShopCopy", () => ({ useShopCopy: () => (key: string) => key }));
vi.mock("@/lib/i18n/ShopLocaleProvider", () => ({ useShopLocale: () => "en" }));

import { AccountDateOfBirthRow } from "./AccountDateOfBirthRow";

function signedIn(dateOfBirth?: string | null) {
  useAuthStore.setState({
    user: { id: "c1", email: "a@example.test", ...(dateOfBirth !== undefined ? { dateOfBirth } : {}) },
    isAuthenticated: true,
    bootstrapped: true,
  });
}

beforeEach(() => {
  updateMe.mockReset();
  fetchCustomerMe.mockReset();
});
afterEach(() => {
  cleanup();
  useAuthStore.getState().reset();
});

/** UAE-G658/G659: My Account asks for a missing date of birth, once. */
describe("AccountDateOfBirthRow", () => {
  it("asks for a missing date of birth, checks it, and saves the day", async () => {
    signedIn(null);
    updateMe.mockResolvedValue({});
    render(<AccountDateOfBirthRow />);
    expect(screen.getByText("account.dateOfBirthAsk")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "account.dateOfBirthAdd" }));
    const input = screen.getByLabelText("account.dateOfBirth");
    fireEvent.change(input, { target: { value: "2999-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "account.save" }));
    expect(screen.getByText("account.dateOfBirthError.inFuture")).toBeInTheDocument();
    expect(updateMe).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "1990-05-12" } });
    fireEvent.click(screen.getByRole("button", { name: "account.save" }));
    await waitFor(() => expect(updateMe).toHaveBeenCalledWith({ dateOfBirth: "1990-05-12" }));
  });

  it("shows a date on file without an edit button", () => {
    signedIn("1990-05-12");
    render(<AccountDateOfBirthRow />);
    expect(screen.getByText("12 May 1990")).toBeInTheDocument();
    expect(screen.getByText("account.dateOfBirthLocked")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("reads the profile when the sign-in did not say whether a date is on file", async () => {
    signedIn(undefined);
    fetchCustomerMe.mockResolvedValue({
      id: "c1",
      email: "a@example.test",
      phoneE164: null,
      firstName: null,
      lastName: null,
      fullName: null,
      zoneId: null,
      isEmailVerified: true,
      dateOfBirth: "1985-01-01",
    });
    render(<AccountDateOfBirthRow />);
    expect(await screen.findByText("1 January 1985")).toBeInTheDocument();
    expect(fetchCustomerMe).toHaveBeenCalledTimes(1);
  });
});
