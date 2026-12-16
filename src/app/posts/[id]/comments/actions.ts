"use server";

import { validateComment, type SubmitCommentResult } from "@/lib/comment-form";
import { createPostComment } from "@/lib/jsonplaceholder";
import { getPost } from "@/lib/posts";

const UNKNOWN_POST: SubmitCommentResult = {
  ok: false,
  message: "This post doesn't exist.",
  fieldErrors: {},
};

const PUBLISH_FAILED: SubmitCommentResult = {
  ok: false,
  message: "We couldn't publish your comment. Please try again.",
  fieldErrors: {},
};

export async function submitComment(
  postId: number,
  input: unknown,
): Promise<SubmitCommentResult> {
  if (typeof postId !== "number" || !Number.isSafeInteger(postId) || postId < 1) {
    return UNKNOWN_POST;
  }

  const validation = validateComment(input);
  if (!validation.ok) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: validation.fieldErrors,
    };
  }

  try {
    const post = await getPost(postId);
    if (!post) {
      return UNKNOWN_POST;
    }
    const comment = await createPostComment(post.id, validation.data);
    return { ok: true, comment: { ...comment, postId: post.id } };
  } catch (error) {
    console.error("Failed to publish a comment", error);
    return PUBLISH_FAILED;
  }
}
