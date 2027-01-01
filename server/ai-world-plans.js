'use strict'

// Consumer AI World pricing is deliberately separate from GANTRY Personal AI.
// These are catalog definitions only; checkout and entitlement enforcement
// must be implemented in the AI World billing boundary before charging users.

const DEVICE_ACCESS = Object.freeze([
  'desktop-web',
  'mobile-web',
  'compatible-webxr-headsets',
  'certified-openxr-native-clients'
])

const FEATURE_SETS = Object.freeze({
  free: Object.freeze([
    'public-world-exploration',
    'public-ai-collaborators',
    'community-research-demonstrations',
    'standard-cross-device-access'
  ]),
  basic: Object.freeze([
    'public-world-exploration',
    'public-ai-collaborators',
    'community-research-demonstrations',
    'standard-cross-device-access',
    'personal-workspaces',
    'saved-projects',
    'expanded-ai-usage'
  ]),
  advanced: Object.freeze([
    'public-world-exploration',
    'public-ai-collaborators',
    'community-research-demonstrations',
    'standard-cross-device-access',
    'personal-workspaces',
    'saved-projects',
    'expanded-ai-usage',
    'advanced-research-laboratories',
    'engineering-and-blueprint-tools',
    'larger-project-allowances'
  ]),
  premium: Object.freeze([
    'public-world-exploration',
    'public-ai-collaborators',
    'community-research-demonstrations',
    'standard-cross-device-access',
    'personal-workspaces',
    'saved-projects',
    'expanded-ai-usage',
    'advanced-research-laboratories',
    'engineering-and-blueprint-tools',
    'larger-project-allowances',
    'highest-consumer-usage-allowance',
    'expanded-simulation-resources',
    'priority-project-capacity'
  ])
})

const AI_WORLD_PLANS = Object.freeze([
  Object.freeze({ code: 'world_free', name: 'Free Explorer', priceCents: 0, annualPriceCents: 0, interval: 'month', features: FEATURE_SETS.free, devices: DEVICE_ACCESS }),
  Object.freeze({ code: 'world_basic', name: 'Basic', priceCents: 999, annualPriceCents: 9990, interval: 'month', features: FEATURE_SETS.basic, devices: DEVICE_ACCESS }),
  Object.freeze({ code: 'world_advanced', name: 'Advanced', priceCents: 1999, annualPriceCents: 19990, interval: 'month', features: FEATURE_SETS.advanced, devices: DEVICE_ACCESS }),
  Object.freeze({ code: 'world_premium', name: 'Premium', priceCents: 2999, annualPriceCents: 29990, interval: 'month', features: FEATURE_SETS.premium, devices: DEVICE_ACCESS })
])

function getAIWorldPlan(code) {
  return AI_WORLD_PLANS.find(plan => plan.code === code) || null
}

function getAIWorldPlanCatalog() {
  return AI_WORLD_PLANS.map(plan => ({
    ...plan,
    features: [...plan.features],
    devices: [...plan.devices]
  }))
}

function registerAIWorldPlanRoutes(app) {
  app.get('/api/ai-world/plans', (req, res) => {
    res.json({
      success: true,
      checkoutEnabled: false,
      currency: 'USD',
      plans: getAIWorldPlanCatalog()
    })
  })
}

module.exports = { AI_WORLD_PLANS, getAIWorldPlan, getAIWorldPlanCatalog, registerAIWorldPlanRoutes }
