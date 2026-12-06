import { QueryClient } from "@tanstack/react-query";

// One cache for the whole app. A failed read is retried once; a mutation
// never retries by itself (a double like or comment would be a bug).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});
