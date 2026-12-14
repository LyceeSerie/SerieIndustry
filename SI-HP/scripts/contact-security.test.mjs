import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

// test('contact cards use local icons and do not expose an invalid Discord invitation', () => {
//   const page = read('../src/views/ContactPage.vue')
//   assert.doesNotMatch(page, /icon="https?:\/\//)
//   assert.doesNotMatch(page, /discord\.gg\/52EFRXVR/)
//   assert.match(page, /Discord内のユーザー検索で @lserie を検索/)
//   assert.match(page, /パスワード、認証コード、ソフトウェアのインストールを求めることはありません/)
//   for (const name of ['x', 'discord', 'mail', 'bluesky', 'misskey', 'vrchat']) {
//     assert.match(page, new RegExp(`/contact-icons/${name}\\.svg`))
//     assert.equal(existsSync(new URL(`../public/contact-icons/${name}.svg`, import.meta.url)), true, name)
//   }
// })

test('external contact links isolate the new tab and static cards are non-interactive', () => {
  const card = read('../src/views/components/ContactCard.vue')
  assert.match(card, /external \? 'noopener noreferrer' : undefined/)
  assert.match(card, /:is="url \? 'a' : 'div'"/)
  assert.match(card, /contact-card--static/)
})

test('Pages deployment uses an isolated artifact and rejects development directories', () => {
  const workflow = read('../../.github/workflows/deploy-spa.yml')
  assert.match(workflow, /runner\.temp.*serieindustry-pages-artifact/)
  assert.match(workflow, /git worktree add --detach/)
  assert.match(workflow, /find "\$DEPLOY_DIR" -type d -name node_modules/)
  assert.doesNotMatch(workflow, /mkdir deploy_temp|cp -r SI-HP\/dist\/\* deploy_temp/)
})
