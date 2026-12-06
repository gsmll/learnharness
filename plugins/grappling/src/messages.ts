/** Reduce a native agent message to what the plugin UI needs: role, visible text and tool names. */
export interface PlainMessage {
  role: string;
  text: string;
  tools: string[];
}

function field(value: unknown, key: string): unknown {
  return value && typeof value === "object" && key in value ? (value as Record<string, unknown>)[key] : undefined;
}

export function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const out: string[] = [];
  for (const part of content) if (field(part, "type") === "text" && typeof field(part, "text") === "string") out.push(field(part, "text") as string);
  return out.join("\n");
}

export function plainMessage(message: unknown): PlainMessage {
  const content = field(message, "content");
  const tools: string[] = [];
  if (Array.isArray(content)) for (const part of content) if (field(part, "type") === "toolCall" && typeof field(part, "name") === "string") tools.push(field(part, "name") as string);
  const role = field(message, "role");
  return { role: typeof role === "string" ? role : "unknown", text: messageText(content), tools };
}
