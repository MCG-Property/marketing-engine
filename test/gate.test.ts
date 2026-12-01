import assert from 'node:assert/strict'
import test from 'node:test'
import { webHandler } from '../api/index.ts'

const password = 'g8-test'

function withHost(run: () => Promise<void>): Promise<void> {
  const previousVercel = process.env.VERCEL
  const previousPassword = process.env.DASHBOARD_PASSWORD
  return run().finally(() => {
    if (previousVercel === undefined) delete process.env.VERCEL
    else process.env.VERCEL = previousVercel
    if (previousPassword === undefined) delete process.env.DASHBOARD_PASSWORD
    else process.env.DASHBOARD_PASSWORD = previousPassword
  })
}

test('a hosted page asks for the password and a subpage stays behind it', async () => {
  await withHost(async () => {
    process.env.VERCEL = '1'
    process.env.DASHBOARD_PASSWORD = password
    const home = await webHandler(new Request('http://127.0.0.1/'))
    const homeHtml = await home.text()
    assert.equal(home.status, 401)
    assert.match(homeHtml, /name="password"/)
    assert.equal(homeHtml.includes('Needs you'), false)
    const content = await webHandler(new Request('http://127.0.0.1/content'))
    assert.equal(content.status, 401)
    assert.equal((await content.text()).includes('Team profile'), false)
    const wrong = await webHandler(new Request('http://127.0.0.1/enter', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'password=nope&next=%2Fcontent',
    }))
    assert.equal(wrong.status, 401)
    assert.match(await wrong.text(), /That password is not right/)
    const entered = await webHandler(new Request('http://127.0.0.1/enter', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `password=${password}&next=%2Fcontent`,
    }))
    assert.equal(entered.status, 303)
    assert.equal(entered.headers.get('location'), '/content')
    const cookie = entered.headers.get('set-cookie') ?? ''
    assert.match(cookie, /HttpOnly/)
    assert.equal(cookie.includes(password), false)
    const opened = await webHandler(new Request('http://127.0.0.1/content', { headers: { cookie } }))
    assert.equal(opened.status, 200)
    assert.match(await opened.text(), /<h1[^>]*>Content<\/h1>/)
    const bridge = await webHandler(new Request('http://127.0.0.1/approvals/inbox'))
    assert.equal(bridge.status, 401)
    assert.match(await bridge.text(), /unauthorized/)
  })
})

test('a hosted page stays locked when the password is missing', async () => {
  await withHost(async () => {
    process.env.VERCEL = '1'
    delete process.env.DASHBOARD_PASSWORD
    const home = await webHandler(new Request('http://127.0.0.1/reviews'))
    const html = await home.text()
    assert.equal(home.status, 503)
    assert.match(html, /This page is locked/)
    assert.equal(html.includes('name="password"'), false)
  })
})
