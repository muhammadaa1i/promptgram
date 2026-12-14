import type { RouteObject } from "react-router";
import { RequireMember } from "@/features/auth";
import { SessionWatcher } from "@/features/auth";
import { VisitorsOnly } from "@/features/auth";
import { AppLayout } from "../components/AppLayout";
import { FeedPage } from "@/features/posts";
import { LoginPage } from "@/features/auth";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { PostEditPage } from "@/features/posts";
import { PostNewPage } from "@/features/posts";
import { PostPage } from "@/features/posts";
import { ProfilePage } from "@/features/profile";
import { RegisterPage } from "@/features/auth";
import { SearchPage } from "@/features/search";

// The route table of docs/frontend.md, section 1. The API still checks
// everything; the guards only decide what to show.
export const routes = [
  {
    element: <SessionWatcher />,
    children: [
      {
        element: <VisitorsOnly />,
        children: [{ path: "/login", element: <LoginPage /> }],
      },
      {
        element: <VisitorsOnly ignoreNext />,
        children: [{ path: "/register", element: <RegisterPage /> }],
      },
      {
        element: <RequireMember />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/", element: <FeedPage /> },
              { path: "/posts/new", element: <PostNewPage /> },
              { path: "/posts/:id", element: <PostPage /> },
              { path: "/posts/:id/edit", element: <PostEditPage /> },
              { path: "/search", element: <SearchPage /> },
              { path: "/u/:username", element: <ProfilePage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
] satisfies RouteObject[];
