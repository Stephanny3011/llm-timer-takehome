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

## Example Usage

1. **Start a timer:**

```bash
curl -s -X POST [http://127.0.0.1:3000/api/chat](http://127.0.0.1:3000/api/chat) \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Start a pasta timer for ten minutes."}]}'
```

Calls `start_timer` with `durationSeconds: 600`.

2. **Start Another Timer Manualy:**

<img width="674" height="781" alt="image" src="https://github.com/user-attachments/assets/3e0d9bdd-2196-4986-87c0-d6dbeb0517cc" />



2. **Compare and pause the shortest timer:**

```bash
curl -s -X POST [http://127.0.0.1:3000/api/chat](http://127.0.0.1:3000/api/chat) \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Pause whichever timer has less time left."}]}'
```

Calls `list_timers` to inspect current `remainingSeconds`, then calls `pause_timer` with the ID of the timer with less time left.

3. **Handle a missing timer:**

```bash
curl -s -X POST [http://127.0.0.1:3000/api/chat](http://127.0.0.1:3000/api/chat) \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Cancel the coffee timer"}]}'
```

Calls `list_timers`, confirms no matching timer exists, and reports this clearly without modifying active timers.

## Design Decisions

- **Bounded tool-calling loop:** Uses a `5`-step loop (`for (let step = 0; step < 5; step++)`) to support multi-step actions (e.g., `list_timers` followed by `pause_timer`) while preventing infinite loops.
- **Live store as the source of truth:** The system prompt requires calling `list_timers` before pausing or canceling by name or condition so the model always acts on exact IDs and real-time `remainingSeconds`.
- **Structured error handling:** Store errors are caught and returned to the model as `{ code, error }` JSON payloads, allowing clear user-facing responses without crashing the server.

## Future Improvements

- Add runtime schema validation (e.g., `zod`) for tool arguments before invoking `store.*`.
- Add unit/integration tests with mocked OpenRouter responses to test the tool-calling loop offline.
- Add request timeouts and retry logic for transient upstream errors (`429` / `5xx`).
