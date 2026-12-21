
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const tools = [
  {
    type: "function",
    function: {
      name: "list_timers",
      description: "List all active, paused, and expired timers with their id, name, remainingSeconds, and status.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "start_timer",
      description: "Start a new named timer.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Unique, non-blank timer name." },
          durationSeconds: { type: "integer", description: "Duration in positive whole seconds." },
        },
        required: ["name", "durationSeconds"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "pause_timer",
      description: "Pause a currently running timer by its ID.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "string", description: "The ID of the timer to pause." },
        },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cancel_timer",
      description: "Cancel and remove a timer by its ID.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "string", description: "The ID of the timer to cancel." },
        },
        required: ["id"],
      },
    },
  },
];

function executeTool(name, args, store) {
  console.log(`\n[TOOL CALL] ${name}`, JSON.stringify(args));
  try {
    let result;
    if (name === "list_timers") {
      result = store.list();
    } else if (name === "start_timer") {
      result = store.start({ name: args.name, durationSeconds: args.durationSeconds });
    } else if (name === "pause_timer") {
      result = store.pause({ id: args.id });
    } else if (name === "cancel_timer") {
      result = store.cancel({ id: args.id });
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
    console.log(`[TOOL RESULT] ${name}`, JSON.stringify(result));
    return result;
  } catch (err) {
    const errorPayload = {
      code: err.code || "TOOL_ERROR",
      error: err.message || String(err),
    };
    console.log(`[TOOL ERROR] ${name}`, JSON.stringify(errorPayload));
    return errorPayload;
  }
}

export async function chatHandler({ messages, store }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-lightning:free";

  if (!apiKey) {
    throw new Error("Falta OPENROUTER_API_KEY en el archivo .env");
  }

  const conversation = [
    {
      role: "system",
      content:
        "You are a helpful timer assistant. Always use the provided tools to inspect, start, pause, or cancel timers. " +
        "Before pausing or canceling a timer by name or condition (like 'less time left'), call list_timers first to get its exact ID and current remainingSeconds. " +
        "Report clearly what changed or why nothing changed based strictly on the tool results.",
    },
    ...messages,
  ];

  for (let step = 0; step < 5; step++) {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: conversation,
        tools,
        tool_choice: "auto",
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message;
    if (!message) throw new Error("Respuesta vacía del modelo");

    conversation.push(message);

    if (!message.tool_calls || message.tool_calls.length === 0) {
      return message.content?.trim() || "Listo.";
    }

    for (const toolCall of message.tool_calls) {
      const fnName = toolCall.function.name;
      const fnArgs = JSON.parse(toolCall.function.arguments || "{}");
      const result = executeTool(fnName, fnArgs, store);

      conversation.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    }
  }

  return "No se pudo completar la acción tras varios intentos con las herramientas.";
}
