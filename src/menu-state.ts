/** A language-button click opens its popup even when Appearance is showing.
 * Closing the unrelated overlay must not steal focus or swallow the click. */
export function toggleLocaleMenu(
 menu:Pick<HTMLElement,'hidden'>,
 toggle:Pick<HTMLElement,'setAttribute'>,
 closeAppearance:()=>void
){
 const opening=menu.hidden
 if(opening)closeAppearance()
 menu.hidden=!opening
 toggle.setAttribute('aria-expanded',String(opening))
}
