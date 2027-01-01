const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { AI_WORLD_PLANS, getAIWorldPlan, getAIWorldPlanCatalog } = require('../server/ai-world-plans')

describe('AI World subscription catalog', () => {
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

  it('returns a safe catalog copy without exposing mutable source arrays', () => {
    const catalog = getAIWorldPlanCatalog()
    catalog[0].features.push('unexpected-feature')
    catalog[0].devices.push('untested-headset')
    assert.equal(getAIWorldPlan('world_free').features.includes('unexpected-feature'), false)
    assert.equal(getAIWorldPlan('world_free').devices.includes('untested-headset'), false)
  })
})
