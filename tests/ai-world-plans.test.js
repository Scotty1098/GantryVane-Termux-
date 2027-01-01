const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { AI_WORLD_PLANS, getAIWorldPlan, getAIWorldPlanCatalog } = require('../server/ai-world-plans')
const { withServer, json } = require('./helpers')

async function register(baseUrl, email) {
  const result = await json(baseUrl, '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'correct-horse-battery' })
  })
  assert.equal(result.response.status, 201)
  return result.body.token
}

describe('AI World subscription catalog', () => {
  it('returns free access by default and requires authentication', async () => {
    await withServer(async ({ baseUrl }) => {
      const anonymous = await json(baseUrl, '/api/ai-world/access')
      assert.equal(anonymous.response.status, 401)

      const token = await register(baseUrl, 'world-access@example.com')
      const access = await json(baseUrl, '/api/ai-world/access', {
        headers: { Authorization: 'Bearer ' + token }
      })
      assert.equal(access.response.status, 200)
      assert.equal(access.body.product, 'ai-world')
      assert.equal(access.body.planCode, 'world_free')
      assert.equal(access.body.entitlementStatus, 'free')
      assert.equal(access.body.paidAccessEnabled, false)
      assert.ok(access.body.devices.includes('compatible-webxr-headsets'))
    })
  })

  it('publishes the four approved consumer tiers and annual prices', () => {
    assert.deepEqual(AI_WORLD_PLANS.map(plan => [plan.code, plan.priceCents]), [
      ['world_free', 0],
      ['world_basic', 999],
      ['world_advanced', 1999],
      ['world_premium', 2999]
    ])
    for (const plan of AI_WORLD_PLANS) {
      assert.equal(plan.annualPriceCents, plan.priceCents * 10)
    }
  })

  it('keeps supported device access consistent across subscription tiers', () => {
    const expected = AI_WORLD_PLANS[0].devices
    for (const plan of AI_WORLD_PLANS) {
      assert.deepEqual(plan.devices, expected)
    }
    assert.ok(expected.includes('compatible-webxr-headsets'))
    assert.ok(expected.includes('certified-openxr-native-clients'))
  })

  it('returns a known plan or null for an unknown plan code', () => {
    assert.equal(getAIWorldPlan('world_advanced').name, 'Advanced')
    assert.equal(getAIWorldPlan('personal_ai_paid'), null)
    assert.equal(getAIWorldPlan('unknown'), null)
  })

  it('serves the AI World plan catalog without enabling checkout', async () => {
    await withServer(async ({ baseUrl }) => {
      const result = await json(baseUrl, '/api/ai-world/plans')
      assert.equal(result.response.status, 200)
      assert.equal(result.body.success, true)
      assert.equal(result.body.checkoutEnabled, false)
      assert.equal(result.body.plans.length, 4)
      assert.equal(result.body.plans[1].priceCents, 999)
    })
  })

  it('returns a safe catalog copy without exposing mutable source arrays', () => {
    const catalog = getAIWorldPlanCatalog()
    catalog[0].features.push('unexpected-feature')
    catalog[0].devices.push('untested-headset')
    assert.equal(getAIWorldPlan('world_free').features.includes('unexpected-feature'), false)
    assert.equal(getAIWorldPlan('world_free').devices.includes('untested-headset'), false)
  })
})
