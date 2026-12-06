import type { RouteObject } from "react-router";
import { FeedPage } from "@/pages/FeedPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PostEditPage } from "@/pages/PostEditPage";
import { PostNewPage } from "@/pages/PostNewPage";
import { PostPage } from "@/pages/PostPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";

// The route table of docs/frontend.md, section 1. Guards (visitors only,
// members only) wrap these in the auth task.
export const routes = [
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "/", element: <FeedPage /> },
  { path: "/posts/new", element: <PostNewPage /> },
  { path: "/posts/:id", element: <PostPage /> },
  { path: "/posts/:id/edit", element: <PostEditPage /> },
  { path: "/u/:username", element: <ProfilePage /> },
  { path: "*", element: <NotFoundPage /> },
] satisfies RouteObject[];
