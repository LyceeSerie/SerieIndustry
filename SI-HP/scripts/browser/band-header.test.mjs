import assert from 'node:assert/strict'
import test from 'node:test'
import { webkit } from 'playwright'
import { createServer } from 'vite'

const actionOrder = [
  '動画プレーヤー', 'イベントカレンダー', 'メンバー募集検索', 'Discord', '運営情報', 'マイページ',
]

// The original bug let the wordmark overflow its button into the first action.
async function checkHeader(page, width, compact) {
  await page.setViewportSize({ width, height: 980 })
  const layout = await page.locator('.db-header').evaluate(async header => {
    await document.fonts.ready
    // Let ResizeObserver handle the new viewport before measuring.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const rect = element => element.getBoundingClientRect()
    const logo = rect(header.querySelector('.brand-text'))
    const icon = rect(header.querySelector('.brand-icon'))
    const buttons = [...header.querySelectorAll('.header-actions .db-header-button')]
    const style = getComputedStyle(header)
    const first = rect(buttons[0])
    const last = rect(buttons.at(-1))
    return {
      gap: first.left - Math.max(icon.right, logo.right),
      logoWidth: logo.width,
      iconWidth: icon.width,
      fullWidth: Math.ceil(rect(header.querySelector('.brand')).width + parseFloat(style.columnGap)
        + last.right - first.left + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)),
      overflow: header.scrollWidth - header.clientWidth,
      actionTitles: buttons.map(button => button.title),
      controls: buttons.map((button, index) => ({
        icon: rect(button.querySelector('svg')).width > 0,
        label: rect(button.querySelector('span')).width > 0,
        named: !!button.getAttribute('aria-label') && button.title === button.querySelector('span').textContent,
        sameRow: rect(button).top === first.top,
        clear: !index || rect(button).left >= rect(buttons[index - 1]).right,
        square: rect(button).width === 36 && rect(button).height === 36,
      })),
    }
  })
  assert.ok(layout.gap >= (width > 760 ? 18 : 6) - 0.5, `${width}px: logo gap ${layout.gap}px`)
  assert.equal(layout.overflow, 0, `${width}px: header overflow`)
  assert.ok(layout.iconWidth > 0, `${width}px: missing home icon`)
  if (width > 760) assert.equal(layout.logoWidth, 219, `${width}px: trimmed wordmark`)
  assert.deepEqual(layout.actionTitles, actionOrder, `${width}px: header actions and order`)
  for (const control of layout.controls) {
    assert.deepEqual(control, {
      icon: compact, label: !compact, named: true, sameRow: true, clear: true, square: compact,
    }, `${width}px`)
  }
  return layout.fullWidth
}

test('DB header keeps the logo clear of the player and restores labels when they fit', async t => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
  t.after(() => server.close())
  await server.listen()
  const browser = await webkit.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 801, height: 980 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ja-JP',
  })
  await page.route('**/data/vrc-bands.json', route => route.fulfill({ json: { bands: [] } }))
  await page.goto(new URL('/#/VRCBandDB', server.resolvedUrls.local[0]).href)
  await checkHeader(page, 801, true)
  await page.getByRole('button', { name: '動画プレーヤー', exact: true }).tap()
  const player = page.getByRole('region', { name: '動画プレーヤー' })
  await player.waitFor()
  await page.getByRole('button', { name: '停止して閉じる' }).tap()
  await player.waitFor({ state: 'hidden' })

  const required = await checkHeader(page, 1280, false)
  // Use actual font metrics instead of assuming one breakpoint for all platforms.
  await checkHeader(page, required - 2, true)
  await checkHeader(page, required + 2, false)
  for (const width of [768, 761, 760, 375, 320, 801]) await checkHeader(page, width, true)
  await checkHeader(page, 1280, false)
})
