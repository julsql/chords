import { extractBoiteAChansons } from '@gratte/domain';

/**
 * Sends the current page's sheet to the app: dedicated extraction on supported sites,
 * otherwise the selection or the largest <pre> block. The data travels in the URL fragment,
 * so it never reaches a server, and nothing is saved until the user confirms in the editor.
 */
export function bookmarklet(appUrl: string): string {
  // Statements end with semicolons because the code is flattened to one line.
  const script = `(()=>{
const extract=${extractBoiteAChansons.toString()};
const sheet=location.hostname.endsWith('boiteachansons.net')&&document.querySelector('#divPartition');
const selection=String(getSelection());
const pre=[...document.querySelectorAll('pre')].sort((a,b)=>b.innerText.length-a.innerText.length)[0];
const text=sheet?extract(sheet):selection.trim()?selection:pre&&pre.innerText;
if(!text){alert('Sélectionne les accords et paroles, puis reclique.');return}
const [title,artist]=sheet?document.title.split(' - '):[document.title];
window.open(${JSON.stringify(appUrl)}+'#/import='+encodeURIComponent(JSON.stringify({title,artist,text,url:location.href})))
})()`;
  // Percent-encoding keeps the line breaks the serialised function may depend on.
  return 'javascript:' + encodeURIComponent(script);
}
