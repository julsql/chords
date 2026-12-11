/**
 * Sends the selection (or the largest <pre> block) of the current page to the app.
 * The data travels in the URL fragment, so it never reaches a server, and nothing is
 * saved until the user confirms in the editor.
 */
export function bookmarklet(appUrl: string): string {
  return `javascript:(()=>{
const pre=[...document.querySelectorAll('pre')].sort((a,b)=>b.innerText.length-a.innerText.length)[0];
const text=String(getSelection()).trim()?String(getSelection()):pre&&pre.innerText;
if(!text){alert('Sélectionne les accords et paroles, puis reclique.');return}
window.open(${JSON.stringify(appUrl)}+'#/import='+encodeURIComponent(JSON.stringify({title:document.title,text})))
})()`.replace(/\n/g, '');
}
