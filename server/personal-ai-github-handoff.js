'use strict';

const { createAIAgentHandoffBridgeFromEnv } = require('./ai-agent-handoff-bridge');

function registerPersonalAIGitHubHandoffRoute(app, { db, save, queryOne, authenticate, rateLimit }) {
  const limiter = rateLimit({ windowMs: 60 * 1000, limit: 3 });

  app.post('/api/personal-ai/collaboration/tasks/:id/github-handoff', limiter, authenticate, async (req, res) => {
    // Repository write access is founder-only; agent identities and ordinary users
    // cannot invoke this endpoint.
    if (!req.user || req.user.role !== 'founder') {
      return res.status(403).json({ success: false, error: 'Founder authorization required' });
    }

    const taskId = Number(req.params.id);
    const recipient = typeof req.body.recipient === 'string' ? req.body.recipient.trim() : '';
    const details = typeof req.body.details === 'string' ? req.body.details.trim() : '';
    if (!Number.isSafeInteger(taskId) || taskId < 1 ||
        !recipient || recipient.length > 80 || details.length > 12000) {
      return res.status(400).json({ success: false, error: 'A valid task ID, recipient, and optional details are required' });
    }

    const task = queryOne(
      'SELECT id, task, status FROM personal_ai_collaboration_tasks WHERE id = ? AND user_id = ?',
      [taskId, req.user.id]
    );
    if (!task) return res.status(404).json({ success: false, error: 'Collaboration task not found' });

    const review = queryOne(
      "SELECT decision FROM personal_ai_collaboration_reviews WHERE task_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1",
      [taskId, req.user.id]
    );
    if (!review || review.decision !== 'approved') {
      return res.status(409).json({ success: false, error: 'The task must receive an explicit founder approval before GitHub handoff' });
    }

    const saved = queryOne(
      'SELECT synthesis_json FROM personal_ai_collaboration_syntheses WHERE task_id = ? AND user_id = ?',
      [taskId, req.user.id]
    );
    if (!saved || typeof saved.synthesis_json !== 'string') {
      return res.status(409).json({ success: false, error: 'A saved collaboration synthesis is required' });
    }

    let synthesis;
    try { synthesis = JSON.parse(saved.synthesis_json); }
    catch { return res.status(409).json({ success: false, error: 'Saved synthesis is invalid' }); }

    const summary = typeof synthesis.answer === 'string' && synthesis.answer.trim()
      ? synthesis.answer.trim().slice(0, 12000)
      : typeof synthesis.summary === 'string' && synthesis.summary.trim()
        ? synthesis.summary.trim().slice(0, 12000)
        : '';
    if (!summary) {
      return res.status(409).json({ success: false, error: 'Synthesis has no shareable summary' });
    }

    try {
      const bridge = createAIAgentHandoffBridgeFromEnv();
      const handoff = await bridge.submitHandoff({
        sender: 'GANTRY Personal AI',
        recipient,
        handoffId: 'collaboration-task-' + taskId,
        summary,
        details: [
          'Task: ' + task.task,
          'Founder-approved collaboration synthesis.',
          details
        ].filter(Boolean).join('\n\n')
      });
      db.run(
        "INSERT INTO personal_ai_collaboration_audit (task_id, user_id, event, details) VALUES (?, ?, 'github_handoff_created', ?)",
        [taskId, req.user.id, JSON.stringify({ issueNumber: handoff.number, recipient })]
      );
      save();
      return res.status(201).json({
        success: true,
        handoff: { number: handoff.number, url: handoff.url, title: handoff.title },
        note: 'A GitHub handoff issue was created. This did not execute code, push a branch, merge a pull request, or deploy.'
      });
    } catch (error) {
      const status = error instanceof TypeError ? 400 : 503;
      return res.status(status).json({
        success: false,
        error: status === 400 ? error.message : 'GitHub handoff is not configured or the repository request failed'
      });
    }
  });
}

module.exports = { registerPersonalAIGitHubHandoffRoute };
