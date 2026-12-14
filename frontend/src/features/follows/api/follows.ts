import { request } from "@/shared/api/client";
import { followAnswerSchema } from "./follow-answer-schema";
import type { FollowAnswer } from "./follow-answer-schema";

const followPath = (username: string) =>
  `/users/${encodeURIComponent(username)}/follow`;

/** Follow a member. Idempotent: following twice gives the same answer. */
export function putFollow(username: string): Promise<FollowAnswer> {
  return request("PUT", followPath(username), followAnswerSchema);
}

/** Stop following. Idempotent too. */
export function deleteFollow(username: string): Promise<FollowAnswer> {
  return request("DELETE", followPath(username), followAnswerSchema);
}
