import { describe, expect, it } from "vitest";
import { dateOfBirthProblem, formatDateOfBirth, latestDateOfBirth } from "./dateOfBirth";

/** The website's copy of the server's date-of-birth rule (UAE-G658/G659). */
describe("dateOfBirthProblem", () => {
  const now = new Date(2026, 11, 8, 12); // 8 December 2026, local noon

  it("accepts a possible date of birth, including 29 February", () => {
    expect(dateOfBirthProblem("1990-05-12", now)).toBeNull();
    expect(dateOfBirthProblem("1988-02-29", now)).toBeNull();
    expect(dateOfBirthProblem("2013-12-08", now)).toBeNull(); // 13 today
  });

  it("names what is wrong with an impossible one", () => {
    expect(dateOfBirthProblem("", now)).toBe("REQUIRED");
    expect(dateOfBirthProblem("1990-02-30", now)).toBe("NOT_A_DATE");
    expect(dateOfBirthProblem("12/05/1990", now)).toBe("NOT_A_DATE");
    expect(dateOfBirthProblem("2026-12-09", now)).toBe("IN_FUTURE");
    expect(dateOfBirthProblem("2013-12-09", now)).toBe("TOO_YOUNG");
    expect(dateOfBirthProblem("1906-12-07", now)).toBe("TOO_OLD");
  });

  it("caps the date picker at 13 years ago, and shows the day without moving it", () => {
    expect(latestDateOfBirth(now)).toBe("2013-12-08");
    expect(formatDateOfBirth("1990-05-12", "en-GB")).toBe("12 May 1990");
  });
});
