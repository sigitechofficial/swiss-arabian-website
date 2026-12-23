import { zodResolver } from "@hookform/resolvers/zod";
import type { Resolver } from "react-hook-form";
import { writeReviewSchema, type WriteReviewMessages, type WriteReviewValues } from "./review.schema";

/** The write-a-review form's checks. Loaded when a shopper opens the form: see `useWriteReview`. */
export function reviewResolver(messages: WriteReviewMessages): Resolver<WriteReviewValues> {
  return zodResolver(writeReviewSchema(messages));
}
