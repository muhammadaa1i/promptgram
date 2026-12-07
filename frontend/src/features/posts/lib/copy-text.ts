// Copy text to the clipboard. The clipboard API only exists in a secure
// context (HTTPS, localhost); on plain HTTP a hidden textarea and the old
// `execCommand("copy")` still work (docs/frontend.md, section 6).

function copyWithTextarea(text: string): boolean {
  const before = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.opacity = "0";
  document.body.append(area);
  try {
    area.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (before instanceof HTMLElement) before.focus();
  }
}

/** Gives true when the text is on the clipboard. */
export async function copyText(text: string): Promise<boolean> {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // refused (permission, no focus): try the old way
    }
  }
  return copyWithTextarea(text);
}
