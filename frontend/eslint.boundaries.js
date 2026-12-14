// Folder boundaries (docs/frontend.md section 2). The allowed edges:
//   shared -> nothing; auth, attachments, likes -> shared;
//   bookmarks -> shared, auth (who am I, to hide Save on my own post);
//   comments -> shared, auth (who am I, for Delete on my own);
//   posts -> shared, auth, attachments, likes, bookmarks, comments;
//   follows -> shared, auth (who am I, to hide Follow on my own);
//   profile -> shared, auth, posts, follows;
//   app -> every feature, through its index.ts.
// A feature is reached only through "@/features/<name>" (its index.ts);
// tests may import deeper files.
const FEATURES = [
  "auth",
  "attachments",
  "likes",
  "bookmarks",
  "comments",
  "follows",
  "posts",
  "profile",
];

const ALLOWED = {
  auth: [],
  attachments: [],
  likes: [],
  bookmarks: ["auth"],
  comments: ["auth"],
  posts: ["auth", "attachments", "likes", "bookmarks", "comments"],
  follows: ["auth"],
  profile: ["auth", "posts", "follows"],
};

const APP = {
  group: ["@/app", "@/app/**"],
  message: "Features and shared code must not import from app/.",
};
const UP = {
  group: ["../../*", "../../../*"],
  message: "Leave the feature through @/features/<name> or @/shared.",
};
const DEEP = {
  group: ["@/features/*/**"],
  message: "Import another feature through its index.ts: @/features/<name>.",
};

const feature = (name) => ({
  group: FEATURES.filter(
    (f) => f !== name && !ALLOWED[name].includes(f),
  ).flatMap((f) => [`@/features/${f}`, `@/features/${f}/**`]),
  message: `${name} may not import this feature (see eslint.boundaries.js).`,
});

const block = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});

const TESTS = "**/*.test.{ts,tsx}";

export const boundaries = [
  block(
    ["src/shared/**"],
    [
      APP,
      UP,
      {
        group: ["@/features", "@/features/**"],
        message: "shared/ imports nothing from features.",
      },
    ],
  ),
  ...FEATURES.flatMap((name) => {
    const own = feature(name);
    const files = [`src/features/${name}/**`];
    return [
      block(files, [APP, UP, DEEP, own]),
      block(
        [`src/features/${name}/**/${TESTS}`.replace("**/**/", "**/")],
        [APP, UP, own],
      ),
    ];
  }),
  block(["src/app/**"], [DEEP]),
  block([`src/app/**/${TESTS}`], []),
];
