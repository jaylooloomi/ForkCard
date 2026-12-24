import type {Locale} from './config.ts'
declare const __GITHUB_REPOSITORY__:string
export function repositoryLink(){
 const link=document.createElement('a')
 link.id='github-repository-link';link.className='btn';link.target='_blank';link.rel='noopener noreferrer'
 link.innerHTML=githubMark
 const url=githubRepositoryUrl(location.href,__GITHUB_REPOSITORY__)
 if(url)link.href=url
 else link.hidden=true
 return link
}
const ownerPattern=/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/
const repoPattern=/^[a-zA-Z0-9_.-]{1,100}$/
function address(owner:string,repo:string){return ownerPattern.test(owner)&&repoPattern.test(repo)&&repo!=='.'&&repo!=='..'?'https://github.com/'+owner+'/'+repo:null}
export function githubRepositoryUrl(href:string,buildRepository:string){
 try{const u=new URL(href),match=/^([a-zA-Z0-9-]+)\.github\.io$/i.exec(u.hostname);if(match){const project=u.pathname.split('/').filter(Boolean)[0];return address(match[1],project||match[1]+'.github.io')}}catch{return null}
 const parts=buildRepository.split('/');return parts.length===2?address(parts[0],parts[1]):null
}
export const githubRepoLabels:Record<Locale,string>={'zh-TW':'開啟 GitHub 專案倉庫',en:'Open GitHub repository',ja:'GitHub リポジトリを開く',ko:'GitHub 저장소 열기',de:'GitHub-Repository öffnen',fr:'Ouvrir le dépôt GitHub',es:'Abrir repositorio de GitHub',pt:'Abrir repositório GitHub'}
export const githubMark='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M12 .75a11.25 11.25 0 0 0-3.56 21.922c.562.104.768-.245.768-.542 0-.268-.01-.976-.015-1.916-3.13.68-3.79-1.51-3.79-1.51-.512-1.3-1.25-1.646-1.25-1.646-1.02-.696.076-.682.076-.682 1.128.079 1.72 1.158 1.72 1.158 1.005 1.721 2.636 1.224 3.278.936.102-.727.393-1.224.715-1.505-2.5-.285-5.127-1.25-5.127-5.56 0-1.228.439-2.232 1.158-3.018-.116-.285-.502-1.43.11-2.979 0 0 .945-.302 3.094 1.153A10.75 10.75 0 0 1 12 6.19c.956.004 1.92.129 2.82.38 2.148-1.455 3.09-1.153 3.09-1.153.614 1.549.228 2.694.112 2.979.72.786 1.157 1.79 1.157 3.018 0 4.32-2.631 5.272-5.14 5.551.404.35.764 1.037.764 2.09 0 1.51-.014 2.727-.014 3.098 0 .3.202.651.774.54A11.25 11.25 0 0 0 12 .75Z"/></svg>'
