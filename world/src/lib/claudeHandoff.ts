import { blockedLocalTask } from './taskGuard'
import { uid } from './storage'

export type ClaudeHandoffDraft = {
  goal: string
  folderLabel: string
  constraints: string
  testCommand: string
}

export const EMPTY_HANDOFF: ClaudeHandoffDraft = {
  goal: '',
  folderLabel: '',
  constraints: 'Use sample data only. Do not read or write secrets. Ask before any commit.',
  testCommand: 'npm test',
}

export const HANDOFF_CHECKLIST = [
  'Review the diff before any commit.',
  'Never paste secrets, credentials, API keys, or tokens into the brief or the CLI.',
  'Keep permissions scoped to the folder named in the brief.',
  'Do not run this on a confidential employer repository without approval.',
]

export function handoffBlocked(draft: ClaudeHandoffDraft): string | null {
  return blockedLocalTask(`${draft.goal}\n${draft.folderLabel}\n${draft.constraints}\n${draft.testCommand}`)
}

export function buildClaudeBrief(draft: ClaudeHandoffDraft): string {
  const goal = draft.goal.trim() || '(goal not entered)'
  const folder = draft.folderLabel.trim() || '(folder label not entered)'
  const constraints = draft.constraints.trim() || 'Use sample data only. Ask before any commit.'
  const testCommand = draft.testCommand.trim() || '(no test command entered)'
  return [
    'GantryVane local handoff brief for a Claude Code CLI session you start yourself.',
    'This browser did not run Claude Code, did not open a repository, and did not connect to an external AI.',
    'Independent integration guide. Not affiliated with or endorsed by Anthropic.',
    '',
    'Goal:',
    goal,
    '',
    'Working folder label:',
    folder,
    '',
    'Constraints:',
    constraints,
    '',
    'Suggested test command, to run only after you review it:',
    testCommand,
    '',
    'Safety:',
    '- Review diffs before commit.',
    '- Never paste secrets or credentials.',
    '- Keep permissions scoped.',
    '- Do not use a confidential employer repository without approval.',
    '- Stop and ask a human before destructive commands.',
  ].join('\n')
}

export function buildClaudeEnvelope(draft: ClaudeHandoffDraft): string {
  const taskId = uid('task')
  return JSON.stringify(
    {
      protocol: 'local-handoff-draft',
      connected: false,
      sender: 'GantryVane Core',
      receiver: 'Claude Code local CLI (not connected)',
      taskId,
      intent: 'modify-code',
      payload: {
        goal: draft.goal.trim(),
        folderLabel: draft.folderLabel.trim(),
        constraints: draft.constraints.trim(),
        testCommand: draft.testCommand.trim(),
        localOnly: true,
        externalConnection: false,
      },
      timestamp: new Date().toISOString(),
      hopCount: 1,
      status: 'draft-not-sent',
      mcp: {
        note: 'Copyable draft only. This prototype does not open an MCP server or call a tool.',
        tool: 'claude-code-handoff',
        arguments: {
          goal: draft.goal.trim(),
          folderLabel: draft.folderLabel.trim(),
          constraints: draft.constraints.trim(),
          testCommand: draft.testCommand.trim(),
        },
      },
    },
    null,
    2,
  )
}
