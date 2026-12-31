const { evaluate } = require("mathjs");

const HELP = [
  "I'm GANTRY Local, the built-in offline assistant. I run on this server and do not connect to Gemini, OpenAI, PostgreSQL, or an external bot.",
  "",
  "Try:",
  "• calculate 18 * (7 + 3)",
  "• time",
  "• date",
  "• count words: paste your text",
  "• uppercase: paste your text",
  "• lowercase: paste your text",
  "• reverse: paste your text",
  "",
  "I use deterministic local commands, not a hosted generative language model. I won't pretend to know answers outside these tools."
].join("\n");

function respond(raw, now = new Date()) {
  const message = typeof raw === "string" ? raw.trim() : "";
  if (!message) return "Type a message or send 'help' to see what I can do.";
  if (message.length > 4000) return "Please keep each message under 4,000 characters.";

  const normalized = message.toLowerCase();
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(normalized)) {
    return "Hello. I'm GANTRY Local. Send 'help' to see my built-in tools.";
  }
  if (/^(help|what can you do|commands)[?.!]*$/.test(normalized)) return HELP;
  if (/^(time|what time is it)[?.!]*$/.test(normalized)) {
    return "Server local time: " + now.toLocaleTimeString();
  }
  if (/^(date|what is the date|what's the date)[?.!]*$/.test(normalized)) {
    return "Server local date: " + now.toLocaleDateString();
  }

  const calc = message.match(/^(?:calculate|calc|math)\s*:?\s*(.+)$/i);
  const expression = calc ? calc[1] : (/^[\d\s()+\-*/%.^]+$/.test(message) ? message : "");
  if (expression) {
    if (expression.length > 160 || !/^[\d\s()+\-*/%.^]+$/.test(expression)) {
      return "I can calculate basic arithmetic using numbers, parentheses, +, -, *, /, %, and powers.";
    }
    try {
      const result = evaluate(expression);
      if (typeof result !== "number" || !Number.isFinite(result) || Math.abs(result) > 1e100) {
        return "That calculation is outside the supported numeric range.";
      }
      return expression + " = " + Number(result.toPrecision(12));
    } catch {
      return "I couldn't parse that calculation. Try: calculate 18 * (7 + 3)";
    }
  }

  const transforms = [
    { pattern: /^(?:count words|word count)\s*:\s*([\s\S]+)$/i, run: value => "Word count: " + (value.trim() ? value.trim().split(/\s+/).length : 0) },
    { pattern: /^uppercase\s*:\s*([\s\S]+)$/i, run: value => value.toLocaleUpperCase() },
    { pattern: /^lowercase\s*:\s*([\s\S]+)$/i, run: value => value.toLocaleLowerCase() },
    { pattern: /^reverse\s*:\s*([\s\S]+)$/i, run: value => Array.from(value).reverse().join("") }
  ];
  for (const item of transforms) {
    const match = message.match(item.pattern);
    if (match) return item.run(match[1]);
  }

  return "I received your message, but this offline build doesn't have a language model. I can still calculate, tell the server date/time, and transform text. Send 'help' for commands. No external AI service was contacted.";
}

function registerLocalBotRoutes(app, authenticate) {
  app.get("/api/local-bot/status", (req, res) => {
    res.json({
      success: true,
      bot: "GANTRY Local",
      mode: "offline-command-engine",
      externalProviders: [],
      generativeModel: false
    });
  });

  app.post("/api/local-bot/message", authenticate, (req, res) => {
    const message = req.body && typeof req.body.message === "string"
      ? req.body.message
      : "";
    res.json({
      success: true,
      bot: "GANTRY Local",
      message: respond(message)
    });
  });
}

module.exports = { HELP, respond, registerLocalBotRoutes };
