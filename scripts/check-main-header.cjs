const assert = require('node:assert/strict')

// 与主窗口语言无关。普通会话和内网通成品测试各自打开会话后复用。
module.exports = async function checkMainHeader(evaluate) {
  if (process.platform !== 'win32' && process.platform !== 'linux') return

  const layout = await evaluate(`(() => {
    const el = selector => document.querySelector(selector)
    const rect = selector => el(selector).getBoundingClientRect()
    const region = selector => getComputedStyle(el(selector)).getPropertyValue('-webkit-app-region')
    const strip = rect('.drag-strip')
    const titlebar = rect('.app-titlebar')
    const controls = rect('.win-controls')
    const logo = rect('.app-titlebar .pantry-brand-logo')
    const direct = el('.chat .title-button')
    const selectors = ['.avatar-wrap', '.search-box', direct ? '.title-button' : '.head-avatar', '.find-button', '.more-button']
    const blocked = selectors.filter(selector => {
      const r = rect(selector)
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return !el(selector).contains(hit) || r.top < titlebar.bottom - 0.5
    })
    return {
      blocked,
      sizes: [strip.height, titlebar.height, rect('.chat .head').height, controls.width, controls.height],
      logo: logo.left < 24 && logo.top >= 0 && logo.bottom <= titlebar.bottom + 0.5,
      stacked: rect('.chat .head').top >= titlebar.bottom - 0.5 && controls.bottom <= titlebar.bottom + 0.5,
      corner: strip.right <= controls.left && !!document.elementFromPoint(innerWidth - 2, 2)?.closest('.ctrl.close'),
      drag: region('.app-titlebar'),
      stripDrag: region('.drag-strip'),
      direct: !!direct,
      title: region(direct ? '.title-button' : '.head > .title-text')
    }
  })()`)
  assert.deepEqual(layout.sizes, [32, 32, 52, 126, 31], '窗口拖动区、独立顶栏和窗口按钮尺寸有误')
  assert.deepEqual(layout.blocked, [], '内容区控件须位于顶栏下方并可点击')
  assert.ok(layout.logo, '顶栏左上角须显示品牌 logo')
  assert.ok(layout.stacked, '窗口按钮须落在独立顶栏内，内容区标题行在其下方')
  assert.ok(layout.corner, '拖动区不能挡住右上角关闭按钮')
  if (process.platform === 'win32') {
    assert.equal(layout.drag, 'drag', 'Windows 保留原生窗口拖动')
    assert.equal(layout.stripDrag, 'drag', 'Windows 保留原生窗口拖动')
    assert.equal(
      layout.title,
      layout.direct ? 'no-drag' : 'drag',
      'Windows 可点击联系人姓名并拖动标题空白处'
    )
  } else {
    assert.notEqual(layout.stripDrag, 'drag', 'Linux 只使用指针捕获拖窗')
  }
}
