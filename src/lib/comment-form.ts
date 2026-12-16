import { z } from "zod";
import type { Comment } from "./jsonplaceholder";

export const COMMENT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  body: { min: 3, max: 1000 },
} as const;

export const commentInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(COMMENT_LIMITS.name.min, { error: `Name must be at least ${COMMENT_LIMITS.name.min} characters.` })
    .max(COMMENT_LIMITS.name.max, { error: `Name must be ${COMMENT_LIMITS.name.max} characters or fewer.` }),
  email: z
    .string()
    .trim()
    .max(COMMENT_LIMITS.email.max, { error: "Email is too long." })
    .pipe(z.email({ error: "Enter a valid email address." })),
  body: z
    .string()
    .trim()
    .min(COMMENT_LIMITS.body.min, { error: `Comment must be at least ${COMMENT_LIMITS.body.min} characters.` })
    .max(COMMENT_LIMITS.body.max, { error: `Comment must be ${COMMENT_LIMITS.body.max} characters or fewer.` }),
});

export type CommentInput = z.infer<typeof commentInputSchema>;
export type CommentField = keyof CommentInput;
export type CommentDraft = Record<CommentField, string>;
export type CommentFieldErrors = Partial<Record<CommentField, string>>;

export type CommentValidation =
  | { ok: true; data: CommentInput }
  | { ok: false; fieldErrors: CommentFieldErrors };

export type SubmitCommentResult =
  | { ok: true; comment: Comment }
  | { ok: false; message: string; fieldErrors: CommentFieldErrors };

export const EMPTY_COMMENT_DRAFT: CommentDraft = { name: "", email: "", body: "" };

function readText(formData: FormData, field: CommentField): string {
  const value = formData.get(field);
  return typeof value === "string" ? value : "";
}

export function readCommentDraft(formData: FormData): CommentDraft {
  return {
    name: readText(formData, "name"),
    email: readText(formData, "email"),
    body: readText(formData, "body"),
  };
}

export function validateComment(input: unknown): CommentValidation {
  const result = commentInputSchema.safeParse(input);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  const { fieldErrors } = z.flattenError(result.error);
  return {
    ok: false,
    fieldErrors: {
      name: fieldErrors.name?.[0],
      email: fieldErrors.email?.[0],
      body: fieldErrors.body?.[0],
    },
  };
}
