# Timer Workbench — developer take-home

The starter is a working local app for named timers. Your task is to **let a real LLM operate those timers through tools**. We provide the browser interface (including an optional chat panel), timer logic, and local HTTP API; you decide how to connect the model.

## Run the starter

Use Node.js 22 or later. The starter has no dependencies to install and needs no API keys.

```sh
npm start
```

Open http://127.0.0.1:3000. Use the manual controls to try starting, pausing, and cancelling timers. All timer state is in memory and clears when the server stops. Run `npm test` to check the starter.

## Your task

Let a user start, list, pause, and cancel timers in plain English. Use the same live state that the manual controls use, so actions are visible in the timer panel. Use the tool results to accurately report what changed or why nothing changed. Make it easy to see which tools ran, what arguments they received, and what they returned; terminal output is fine.

For example:

- “Start a pasta timer for ten minutes.”
- Start another timer manually, then ask “Pause whichever timer has less time left.”
- “Cancel the coffee timer” when there is no coffee timer.

You can extend the browser app or build a companion CLI. Choose your own language, model, and integration approach. The tools only need to operate the timers. No shell or filesystem actions, hosting, or UI polish are expected. AI coding tools are fine; be ready to explain how your implementation works. If model access is a blocker, get in touch.

## Optional no-cost model access

Use any model and provider you prefer; no purchase is required. One option is OpenRouter:

1. Create an [OpenRouter API key](https://openrouter.ai/keys).
2. Copy `.env.example` to `.env` and set `OPENROUTER_API_KEY`. The example suggests `nvidia/nemotron-3.5-lightning:free`, a tool-capable model. You can choose a different model if the free endpoint is unavailable or rate-limited.
3. Run `npm start`. It loads the project’s `.env` automatically if present. Exported environment variables take precedence. Your own server-side handler can read `process.env.OPENROUTER_API_KEY` and `process.env.OPENROUTER_MODEL`.

This only supplies configuration; the starter does not call OpenRouter or any other model. `.env` is ignored by Git. If you can’t get access to a suitable model, get in touch.

## Optional browser chat hook

The chat panel already sends `POST /api/chat`. No model is configured in the starter, so it shows “Chat is not connected yet.” To use it, pass your own `chat` handler into `createTimerServer({ chat: yourHandler })` in `src/server.js`. The handler receives `{ messages, store }`, where `store` is the same timer store used by the manual controls. Return a non-empty reply string; the server responds with `{ "reply": "..." }`.

The request body is JSON, for example `{"messages":[{"role":"user","content":"What timers are running?"}]}`. The browser sends the completed conversation plus the latest user message. History lives in the tab and resets on reload; the starter limits request bodies to 8 KiB. The hook does not provide prompts, tool definitions, model calls, or tool execution. A companion CLI can skip it entirely.

## Timer API

Base URL: `http://127.0.0.1:3000`. The browser and any companion app use the same server.

| Method and route | Request | Response |
| --- | --- | --- |
| `GET /api/timers` | None | `200` and an array of timer snapshots |
| `POST /api/timers` | JSON, e.g. `{"name":"Tea","durationSeconds":180}` | `201` and the new timer snapshot |
| `POST /api/timers/:id/pause` | No body | `200` and the paused snapshot |
| `DELETE /api/timers/:id` | No body | `200` and `{"id":"<timer-id>"}` |

Example snapshot: `{"id":"<timer-id>","name":"Tea","remainingSeconds":180,"status":"running"}`. Status is `running`, `paused`, or `expired`. `remainingSeconds` rounds up while time is left. Only running timers can be paused. Expired timers stay on the list until cancelled. Names must be nonblank and unique (case-insensitive) among listed timers. Duration must be a positive whole number of seconds.

Errors use JSON like `{"error":{"code":"TIMER_NOT_FOUND","message":"No timer has that ID."}}`. Common statuses are `400` for invalid input, `404` for a missing timer, and `409` for a duplicate name or an action that conflicts with the timer's state.

## Submit

You have the weekend to work at your own pace. A simple working solution is enough; extra features are not expected.

1. Clone this starter and push your work to a new repository you own. A separate private Bitbucket repository is fine: give the reviewers read access. You can also submit from another Git host.
2. Add run and configuration instructions and a couple of example requests. Keep credentials out of the repository, browser code, and traces.
3. Send the hiring team your repository link and, if needed, the branch name. Please don't open a PR against the starter.
