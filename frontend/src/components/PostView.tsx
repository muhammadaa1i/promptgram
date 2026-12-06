import { useRef } from "react";
import type { Post } from "@/api/post-schemas";
import { AuthorActions } from "@/components/AuthorActions";
import { CopyButton } from "@/components/CopyButton";
import { PostCounts } from "@/components/PostCounts";
import { PostAttachments } from "@/components/PostAttachments";
import { PostMeta } from "@/components/PostMeta";
import { PostNotes } from "@/components/PostNotes";
import { PostPrompt } from "@/components/PostPrompt";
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
        <PostNotes notes={post.notes} />
        <PostAttachments attachments={post.attachments} canDelete={isAuthor} />
        <PostCounts likes={post.like_count} comments={post.comment_count} />
        <div className={styles.actions}>
          <CopyButton text={post.prompt} target={prompt} />
          {isAuthor ? (
            <AuthorActions id={post.id} author={post.author.username} />
          ) : null}
        </div>
      </article>
    </main>
  );
}
