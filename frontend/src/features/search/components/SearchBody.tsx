import { MAX_QUERY, MIN_QUERY } from "../lib/search-query";
import type { SearchInput } from "../lib/search-query";
import { SearchNotice } from "./SearchNotice";
import { SearchResults } from "./SearchResults";

/** What sits under the title for what was typed. Nothing is sent until the
 *  text is fit for the API. */
export function SearchBody({ input }: { input: SearchInput }) {
  switch (input.kind) {
    case "empty":
      return <SearchNotice message="Type a word to search the posts." />;
    case "short":
      return (
        <SearchNotice
          message={`Type at least ${MIN_QUERY} characters to search.`}
        />
      );
    case "long":
      return (
        <SearchNotice
          message={`Use at most ${MAX_QUERY} characters to search.`}
        />
      );
    case "bad":
      return (
        <SearchNotice message="This text has a character that is not allowed." />
      );
    case "ok":
      return <SearchResults q={input.q} />;
    default: {
      const unreachable: never = input;
      return unreachable;
    }
  }
}
