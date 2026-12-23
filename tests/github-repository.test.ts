import test from 'node:test'
import assert from 'node:assert/strict'
import{githubRepositoryUrl,githubRepoLabels,githubMark}from'../src/github-repository.ts'
import{locales}from'../src/config.ts'
test('repo icon links exact Pages repository, not profile and not original author after fork',()=>{
 assert.equal(githubRepositoryUrl('https://jaylooloomi.github.io/fork-card/?view=showcase',''), 'https://github.com/jaylooloomi/fork-card')
 assert.equal(githubRepositoryUrl('https://someone.github.io/my-card/','jaylooloomi/fork-card'), 'https://github.com/someone/my-card')
 assert.equal(githubRepositoryUrl('https://someone.github.io/',''), 'https://github.com/someone/someone.github.io')
 assert.equal(githubRepositoryUrl('https://card.example/','someone/my-card'),'https://github.com/someone/my-card')
 assert.equal(githubRepositoryUrl('https://card.example/',''),null)
 assert.equal(githubRepositoryUrl('https://card.example/','evil.com/repo'),null)
})
test('icon is decorative, accessible translated destination labels exist for all eight locales',()=>{
 assert.match(githubMark,/aria-hidden="true"/);for(const l of locales)assert.ok(githubRepoLabels[l])
})
