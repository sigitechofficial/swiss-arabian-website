import { apiGet, apiPost } from "@/lib/api/apiClient";
import { ApiClientError, isNothingThere } from "@/lib/api/apiError";
import { withoutMarketSegment } from "@/lib/site/marketLink";
import {
  ANSWER_PROBLEMS,
  type AnswerProblem,
  type FormAnswers,
  type FormFiles,
  type FormProblems,
  type SentForm,
  type WebsiteForm,
} from "../types";

/** GET /storefront/forms/:key: the form as this market asks it, or null while staff have it off. A failed read is thrown. */
export async function fetchWebsiteForm(
  key: string,
  zoneCode: string,
  language: string,
): Promise<WebsiteForm | null> {
  const params = new URLSearchParams({ zoneCode, language });
  const data = await apiGet<{ form: WebsiteForm | null }>(`/storefront/forms/${encodeURIComponent(key)}?${params.toString()}`, {
    skipAuth: true,
  }).catch((error: unknown) => {
    if (isNothingThere(error)) return null;
    throw error;
  });
  return data?.form?.sections?.length ? data.form : null;
}

/** Tells staff's numbers that the form was seen. Never a reason to trouble the person: a lost count is lost. */
export function countFormView(key: string, zoneCode: string): void {
  void apiPost(`/storefront/forms/${encodeURIComponent(key)}/views`, { zoneCode }, { skipAuth: true }).catch(() => undefined);
}

export type SendWebsiteForm = {
  key: string;
  /** Made once per filled-in form: a retry after a lost answer keeps one answer on the server. */
  requestId: string;
  zoneCode: string;
  language: string;
  answers: FormAnswers;
  files: FormFiles;
  /** The box people never see. */
  extra: string;
};

/** Where it is sent from, for the team that answers: the page, and the campaign its own address names. */
export function formSource({ pathname, search }: Pick<Location, "pathname" | "search">): Record<string, string> {
  const params = new URLSearchParams(search);
  const source: Record<string, string> = { page: withoutMarketSegment(pathname) };
  for (const name of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = params.get(name)?.trim();
    if (value) source[name] = value.slice(0, 200);
  }
  return source;
}

export async function sendWebsiteForm(input: SendWebsiteForm): Promise<SentForm> {
  const body = new FormData();
  body.append("requestId", input.requestId);
  body.append("zoneCode", input.zoneCode);
  body.append("language", input.language);
  body.append("answers", JSON.stringify(input.answers));
  body.append("extra", input.extra);
  body.append("source", JSON.stringify(formSource(window.location)));
  for (const [field, files] of Object.entries(input.files))
    for (const file of files) body.append(field, file, file.name);
  return apiPost<SentForm>(`/storefront/forms/${encodeURIComponent(input.key)}/submissions`, body, { skipAuth: true });
}

/** Why a send did not go through; `answers` names a problem per field. */
export type SendFailure =
  | { kind: "answers"; problems: FormProblems }
  | { kind: "tooMany" | "closed" | "already" | "failed" };

export function sendFailure(error: unknown): SendFailure {
  if (error instanceof ApiClientError) {
    if (error.code === "WEBSITE_FORM_ANSWERS_INVALID") {
      const problems: FormProblems = {};
      const raw = error.context?.problems;
      if (raw && typeof raw === "object")
        for (const [field, problem] of Object.entries(raw))
          if ((ANSWER_PROBLEMS as readonly unknown[]).includes(problem)) problems[field] = problem as AnswerProblem;
      if (Object.keys(problems).length) return { kind: "answers", problems };
    }
    if (error.code === "WEBSITE_FORM_NOT_OPEN") return { kind: "closed" };
    if (error.code === "WEBSITE_FORM_ALREADY_SENT") return { kind: "already" };
    if (error.status === 429) return { kind: "tooMany" };
  }
  return { kind: "failed" };
}
