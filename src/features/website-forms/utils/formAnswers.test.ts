// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { FormField, WebsiteForm } from "../types";
import {
  answerProblem,
  answersToSend,
  askedFields,
  clearDraft,
  fileProblem,
  formSteps,
  readDraft,
  saveDraft,
} from "./formAnswers";

const field = (key: string, type: FormField["type"], more: Partial<FormField> = {}): FormField => ({
  key,
  type,
  label: key,
  help: null,
  placeholder: null,
  required: true,
  half: false,
  photos: false,
  options: null,
  showWhen: null,
  ...more,
});
const options = (...values: string[]) => values.map((value) => ({ value, label: value, note: null, icon: null }));

const form: WebsiteForm = {
  key: "join-our-team",
  version: 3,
  maxFileBytes: 1000,
  sections: [
    {
      key: "team",
      title: "Team",
      intro: null,
      fields: [
        field("team", "CARDS", { options: options("retail", "office") }),
        field("city", "SELECT", { options: options("dubai", "other"), showWhen: { field: "team", in: ["retail"] } }),
        field("where", "TEXT", { showWhen: { field: "city", in: ["other"] } }),
      ],
    },
    { key: "extra", title: "Extra", intro: null, fields: [field("shops", "NUMBER", { showWhen: { field: "team", in: ["*"] } })] },
    { key: "end", title: "End", intro: null, fields: [field("agree", "CONSENT")] },
  ],
};
const phoneOk = () => true;

describe("the questions asked", () => {
  it("follows a chain of conditions, and drops the whole chain with its first answer", () => {
    expect([...askedFields(form, {})]).toEqual(["team", "agree"]);
    expect([...askedFields(form, { team: "retail", city: "other" })]).toEqual(["team", "city", "where", "shops", "agree"]);
    expect([...askedFields(form, { team: "office", city: "other", where: "Al Ain" })]).toEqual(["team", "shops", "agree"]);
  });

  it("leaves out a section with nothing to ask and keeps consent for the last page", () => {
    const { steps, consents } = formSteps(form, askedFields(form, {}));
    expect(steps.map((step) => step.key)).toEqual(["team"]);
    expect(consents.map((item) => item.key)).toEqual(["agree"]);
  });

  it("sends only what is asked now, with 0-9 digits", () => {
    expect(answersToSend(form, { team: "office", city: "other", where: "Al Ain", shops: " \u0661\u0662 ", agree: "true" })).toEqual({
      team: "office",
      shops: "12",
      agree: "true",
    });
  });
});

describe("one answer", () => {
  const problem = (type: FormField["type"], value: string, more: Partial<FormField> = {}) =>
    answerProblem(field("x", type, more), { x: value }, {}, phoneOk);

  it.each([
    ["EMAIL", "name@example.com", null],
    ["EMAIL", "name@example", "INVALID"],
    ["URL", "linkedin.com/in/me", null],
    ["URL", "javascript:alert(1)", "INVALID"],
    ["NUMBER", "\u0665", null],
    ["NUMBER", "-1", "INVALID"],
    ["DATE", "2027-02-30", "INVALID"],
    ["TEXT", "a".repeat(201), "TOO_LONG"],
    ["TEXT", "   ", "REQUIRED"],
  ] as const)("%s %s: %s", (type, value, expected) => {
    expect(problem(type, value)).toBe(expected);
  });

  it("lets an optional question stay empty", () => {
    expect(problem("EMAIL", "", { required: false })).toBeNull();
  });

  it("takes photos only where asked, and no empty or too large file", () => {
    const file = (name: string, size = 10) => new File(["a".repeat(size)], name);
    expect(fileProblem(field("cv", "FILE"), file("cv.PDF"), 1000)).toBeNull();
    expect(fileProblem(field("cv", "FILE"), file("cv.jpg"), 1000)).toBe("FILE_TYPE");
    expect(fileProblem(field("cv", "FILE", { photos: true }), file("cv.jpg"), 1000)).toBeNull();
    expect(fileProblem(field("cv", "FILE"), file("cv.pdf", 0), 1000)).toBe("FILE_TYPE");
    expect(fileProblem(field("cv", "FILE"), file("cv.pdf", 1001), 1000)).toBe("FILE_TOO_LARGE");
  });
});

describe("answers kept in the tab", () => {
  beforeEach(() => sessionStorage.clear());

  it("come back, without choices staff have removed", () => {
    saveDraft(form, { answers: { team: "gone", where: "Al Ain" }, hadFiles: true });
    expect(readDraft(form)).toEqual({ answers: { where: "Al Ain" }, hadFiles: true });
    clearDraft(form);
    expect(readDraft(form)).toBeNull();
  });

  it("come back in a changed form, without the questions it no longer asks", () => {
    saveDraft(form, { answers: { where: "Al Ain", gone: "x" }, hadFiles: false });
    expect(readDraft({ ...form, version: 4 })?.answers).toEqual({ where: "Al Ain" });
  });
});
