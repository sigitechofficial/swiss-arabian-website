import { z } from "zod";
import type { CreateReviewDto, UpdateReviewDto } from "../types/reviews";
import { formError } from "@/lib/i18n/formErrors";

export const reviewFormSchema = z.object({
  rating: z
    .number({ error: formError("formError.chooseRating") })
    .int()
    .min(1, formError("formError.chooseRating"))
    .max(5),
  title: z.string().max(120, formError("formError.titleTooLong")),
  body: z.string().max(4000, formError("formError.reviewTooLong")),
  displayName: z.string().max(80, formError("formError.nameTooLong")),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export const emptyReviewFormValues: ReviewFormValues = {
  rating: 0,
  title: "",
  body: "",
  displayName: "",
};

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function toCreateReviewDto(
  values: ReviewFormValues,
  ids: { productId: string; variantId?: string },
): CreateReviewDto {
  const dto: CreateReviewDto = {
    productId: ids.productId,
    rating: values.rating,
  };
  const title = optionalText(values.title);
  const body = optionalText(values.body);
  const displayName = optionalText(values.displayName);
  if (title) dto.title = title;
  if (body) dto.body = body;
  if (displayName) dto.displayName = displayName;
  if (ids.variantId) dto.variantId = ids.variantId;
  return dto;
}

export function toUpdateReviewDto(values: ReviewFormValues): UpdateReviewDto {
  return {
    rating: values.rating,
    title: optionalText(values.title) ?? "",
    body: optionalText(values.body) ?? "",
    displayName: optionalText(values.displayName) ?? "",
  };
}
