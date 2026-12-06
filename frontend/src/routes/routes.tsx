import type { RouteObject } from "react-router";
import { RequireMember } from "@/auth/RequireMember";
import { SessionWatcher } from "@/auth/SessionWatcher";
import { VisitorsOnly } from "@/auth/VisitorsOnly";
import { AppLayout } from "@/components/AppLayout";
import { FeedPage } from "@/pages/FeedPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { PostEditPage } from "@/pages/PostEditPage";
import { PostNewPage } from "@/pages/PostNewPage";
import { PostPage } from "@/pages/PostPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { RegisterPage } from "@/pages/RegisterPage";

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
              { path: "/u/:username", element: <ProfilePage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
] satisfies RouteObject[];
