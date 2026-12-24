import { zipSync } from 'fflate'
import { showcasePresets, type ShowcasePreset } from './showcase-layouts.ts'

/** PNGs are already compressed. Store their exact bytes in display order. */
export async function showcaseArchive(names:Record<ShowcasePreset,string>,picture:(preset:ShowcasePreset)=>Promise<Blob>){
 const files:Record<string,Uint8Array>={}
 for(const [i,preset] of showcasePresets.entries()){
  const png=await picture(preset)
  files[`0${i+1}-${names[preset]}.png`]=new Uint8Array(await png.arrayBuffer())
 }
 return new Blob([zipSync(files,{level:0})],{type:'application/zip'})
}
