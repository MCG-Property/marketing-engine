import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const workflow = readFileSync(new URL('../.github/workflows/supabase-keepalive.yml', import.meta.url), 'utf8')

test('the keepalive workflow queries the database once a day and stores no secret', () => {
  assert.match(workflow, /cron:\s*"23 18 \* \* \*"/)
  assert.match(workflow, /secrets\.DATABASE_URL/)
  assert.match(workflow, /select 1 as ok/)
  assert.doesNotMatch(workflow, /postgres(?:ql)?:\/\//i)
  assert.doesNotMatch(workflow, /password\s*=\s*['"][^'"]+['"]/i)
})
