export function openPaywall(plan: 'world_pass' | 'world_company' = 'world_pass') {
  const hook = (window as Window & { openPaywall?: (next: string) => void }).openPaywall
  if (typeof hook === 'function') {
    hook(plan)
    return
  }
  console.info('AI World upgrade requested for ' + plan + '. The main app paywall hook is not installed.')
}
