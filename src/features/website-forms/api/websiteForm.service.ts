import { apiGet, apiPost } from "@/lib/api/apiClient";
import { ApiClientError, isNothingThere } from "@/lib/api/apiError";
import {
  ANSWER_PROBLEMS,
  type AnswerProblem,
  type FormAnswers,
  type FormFiles,
  type FormProblems,
  type WebsiteForm,
  type WebsiteFormKey,
} from "../types";

/** GET /storefront/forms/:key: the form as this market asks it, or null while staff have it off. A failed read is thrown. */
export async function fetchWebsiteForm(
  key: WebsiteFormKey,
  zoneCode: string,
  language: string,
): Promise<WebsiteForm | null> {
  const params = new URLSearchParams({ zoneCode, language });
  const data = await apiGet<{ form: WebsiteForm | null }>(`/storefront/forms/${key}?${params.toString()}`, {
    skipAuth: true,
  }).catch((error: unknown) => {
    if (isNothingThere(error)) return null;
    throw error;
  });
  return data?.form?.sections?.length ? data.form : null;
}

export type SendWebsiteForm = {
  key: WebsiteFormKey;
  /** Made once per filled-in form: a retry after a lost answer keeps one answer on the server. */
  requestId: string;
  zoneCode: string;
  language: string;
  answers: FormAnswers;
  files: FormFiles;
  /** The box people never see. */
  extra: string;
};

export async function sendWebsiteForm(input: SendWebsiteForm): Promise<{ reference: string }> {
  const body = new FormData();
  body.append("requestId", input.requestId);
  body.append("zoneCode", input.zoneCode);
  body.append("language", input.language);
  body.append("answers", JSON.stringify(input.answers));
  body.append("extra", input.extra);
  for (const [field, file] of Object.entries(input.files)) body.append(field, file, file.name);
  return apiPost<{ reference: string }>(`/storefront/forms/${input.key}/submissions`, body, { skipAuth: true });
}

/** Why a send did not go through; `answers` names a problem per field. */
export type SendFailure =
  | { kind: "answers"; problems: FormProblems }
  | { kind: "tooMany" | "closed" | "failed" };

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
    if (error.status === 429) return { kind: "tooMany" };
  }
  return { kind: "failed" };
}
