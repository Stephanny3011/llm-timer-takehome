# LLM Timer Take-Home

A Node.js timer workbench connected to an OpenRouter LLM via tool calling, allowing users to manage live timers in plain English.

## LLM Integration (OpenRouter Tool Calling)

The chat handler in `src/chat.js` connects OpenRouter (`nvidia/nemotron-3.5-lightning:free`) to the live timer store and is wired into the server in `src/server.js` via `createTimerServer({ chat: chatHandler })`.

### Available Tools

- `list_timers` — Lists all active, paused, and expired timers with their `id`, `name`, `remainingSeconds`, and `status`.
- `start_timer` — Starts a new named timer with a positive whole-second duration.
- `pause_timer` — Pauses a running timer by its exact ID.
- `cancel_timer` — Cancels and removes a timer by its exact ID.

## Setup

1. Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=nvidia/nemotron-3.5-lightning:free
```

2. Run the starter tests:

```bash
npm test
```

3. Start the server:

```bash
npm start
```

The server listens at `http://127.0.0.1:3000` and logs every tool invocation to the console using `[TOOL CALL]`, `[TOOL RESULT]`, and `[TOOL ERROR]`.

