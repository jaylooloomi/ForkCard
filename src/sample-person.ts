import type {Profile} from './config.ts'
/** The card this project comes with is a sample, and every picture has somebody
 * who would choose it: the sea turtle belongs to a marine engineer. */
export type SamplePerson=Pick<Profile,'telephone'|'email'|'localized'>
/** False as soon as the card carries its owner's name or real contact details. */
export const isSample=(profile:Profile)=>profile.demoContact===true&&profile.name==='Ting-Hsuan Lin'
// The public welcome scene is independent of the profile used to decode older QR links.
export const welcomeLook={theme:'quantum-computer',material:'silicon-wafer',effect:'dot-matrix',textFinish:'copper-foil',effectStrength:50} as const
export function homeDesign(profile:Profile){
 return isSample(profile)&&profile.theme==='ai-robots'&&profile.material==='paper-studio'&&profile.effect==='none'
  &&profile.textFinish===undefined&&profile.effectStrength===undefined?welcomeLook:profile
}
export const withPerson=(profile:Profile,person:SamplePerson|undefined):Profile=>person&&isSample(profile)?{...profile,...person}:profile
