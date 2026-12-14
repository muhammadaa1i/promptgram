import { useRef } from "react";
import type { Post } from "../api/post-schemas";
import { AuthorActions } from "./AuthorActions";
import { CopyButton } from "./CopyButton";
import { PostCounts } from "./PostCounts";
import { PostAttachments } from "@/features/attachments";
import { SaveButton } from "@/features/bookmarks";
import { CommentSection } from "@/features/comments";
import { LikeButton } from "@/features/likes";
import { PostMeta } from "./PostMeta";
import { PostDescription } from "./PostDescription";
import { PostPrompt } from "./PostPrompt";
import styles from "./PostView.module.css";

interface PostViewProps {
  post: Post;
  isAuthor: boolean;
}

/** One whole post: text only, never markup. */
export function PostView({ post, isAuthor }: PostViewProps) {
  const prompt = useRef<HTMLDivElement>(null);
  return (
    <main>
      <article>
        <h1 className={styles.title}>{post.title}</h1>
        <PostMeta post={post} />
        <PostPrompt text={post.prompt} target={prompt} />
        <PostDescription description={post.description} />
        <PostAttachments attachments={post.attachments} canDelete={isAuthor} />
        <PostCounts likes={post.like_count} comments={post.comment_count} />
        <div className={styles.actions}>
          <LikeButton
            id={post.id}
            liked_by_me={post.liked_by_me}
            like_count={post.like_count}
          />
          <SaveButton
            id={post.id}
            author={post.author.username}
            bookmarked_by_me={post.bookmarked_by_me}
          />
          <CopyButton text={post.prompt} target={prompt} />
          {isAuthor ? (
            <AuthorActions id={post.id} author={post.author.username} />
          ) : null}
        </div>
        <CommentSection postId={post.id} />
      </article>
    </main>
  );
}
