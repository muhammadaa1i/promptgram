import { request } from "@/shared/api/client";
import { likeAnswerSchema } from "./like-answer-schema";
import type { LikeAnswer } from "./like-answer-schema";

/** Like a post. Idempotent: liking twice gives the same answer. */
export function putLike(id: number): Promise<LikeAnswer> {
  return request("PUT", `/posts/${id}/like`, likeAnswerSchema);
}

/** Take the like back. Idempotent too. */
export function deleteLike(id: number): Promise<LikeAnswer> {
  return request("DELETE", `/posts/${id}/like`, likeAnswerSchema);
}
