import { useSearchBox } from "../hooks/use-search-box";
import styles from "./SearchBox.module.css";

/** The search box of the header: Enter or Search opens the results. */
export function SearchBox() {
  const { text, onChange, submit } = useSearchBox();
  return (
    <form role="search" onSubmit={submit} className={styles.box}>
      <input
        type="search"
        name="q"
        aria-label="Search posts"
        placeholder="Search posts"
        autoComplete="off"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        className={styles.input}
      />
      <button type="submit">Search</button>
    </form>
  );
}
