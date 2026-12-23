import type { Locale } from './config'
/** Original, inline vector flag marks: no external fonts, emoji or CDN. */
const twSun=Array.from({length:24},(_,i)=>{
 const a=i*Math.PI/12-Math.PI/2,r=i%2===0?3.65:1.85
 return (7.5+Math.cos(a)*r).toFixed(2)+','+(5+Math.sin(a)*r).toFixed(2)
}).join(' ')
export const languageOptions:Record<Locale,{name:string;short:string;flag:string}>={
 'zh-TW':{name:'繁體中文',short:'繁中',flag:'<rect width="30" height="20" fill="#d7282f"/><rect width="15" height="10" fill="#143d8e"/><polygon points="'+twSun+'" fill="#fff"/><circle cx="7.5" cy="5" r="2" fill="#fff"/>'},
 en:{name:'English',short:'EN',flag:'<rect width="30" height="20" fill="#17336b"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c83d42" stroke-width="1.5"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c83d42" stroke-width="3.2"/>'},
 ja:{name:'日本語',short:'日本語',flag:'<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bd2340"/>'},
 ko:{name:'한국어',short:'한국어',flag:'<rect width="30" height="20" fill="#fff"/><g transform="rotate(26 15 10)"><path d="M9.3 10a5.7 5.7 0 1 1 11.4 0a2.85 2.85 0 0 1-5.7 0a2.85 2.85 0 0 0-5.7 0Z" fill="#d84645"/><path d="M9.3 10a5.7 5.7 0 0 0 11.4 0a2.85 2.85 0 0 1-5.7 0a2.85 2.85 0 0 0-5.7 0Z" fill="#245aa8"/></g><g stroke="#262626" stroke-width=".77"><path d="M4 3l3 3m-4-2l3 3m-4-2l3 3M23 3l-3 3m4-2l-1.3 1.3m-.7.7L21 7m4-2l-3 3M4 17l3-3m-4 2l1.2-1.2m.8-.8L6 13m-4 2l3-3M23 17l-3-3m4 2l-3-3m4 2l-1.1-1.1m-.9-.9L22 12"/></g>'},
 de:{name:'Deutsch',short:'DE',flag:'<rect width="30" height="20" fill="#111"/><rect y="6.667" width="30" height="6.667" fill="#cf3038"/><rect y="13.334" width="30" height="6.666" fill="#f4c447"/>'},
 fr:{name:'Français',short:'FR',flag:'<rect width="10" height="20" fill="#254b8b"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#d6454c"/>'},
 es:{name:'Español',short:'ES',flag:'<rect width="30" height="20" fill="#b82b37"/><rect y="5" width="30" height="10" fill="#f5c443"/><rect x="8" y="8" width="3" height="5" rx=".7" fill="#a83237"/><path d="M8.5 7h2l-.2 1h-1.6z" fill="#b82b37"/>'},
 pt:{name:'Português',short:'PT',flag:'<rect width="30" height="20" fill="#ad2636"/><rect width="12" height="20" fill="#2d783d"/><circle cx="12" cy="10" r="4" fill="none" stroke="#edc743" stroke-width="1.2"/><path d="M10 7.8h4v4.4l-2 1.3-2-1.3z" fill="#fff" stroke="#b72a3a" stroke-width=".8"/><circle cx="12" cy="10" r=".9" fill="#31528b"/>'}
}
export function flagMark(locale:Locale){
 return '<svg class="locale-flag" width="24" height="16" viewBox="0 0 30 20" aria-hidden="true" focusable="false">'+languageOptions[locale].flag+'</svg>'
}
export const localeCheck='<svg class="locale-check" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8 6.5 11 12.5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
