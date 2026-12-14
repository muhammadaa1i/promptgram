import { useSearchParams } from "react-router";
import { SearchBody } from "../components/SearchBody";
import { readQuery } from "../lib/search-query";

/** /search?q=... : the posts that match, read from the address. */
export function SearchPage() {
  const [params] = useSearchParams();
  return (
    <main>
      <h1>Search</h1>
      <SearchBody input={readQuery(params.get("q"))} />
    </main>
  );
}
