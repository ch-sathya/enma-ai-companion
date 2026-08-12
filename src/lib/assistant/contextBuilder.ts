import { AssistantProfile } from "./profile";
import { Memory } from "./memory";
import { Task, isOverdue, isDueToday } from "./tasks";

interface BuildArgs {
  basePersonaPrompt: string;
  profile: AssistantProfile;
  memories: Memory[];
  tasks: Task[];
}

const fmtDate = (iso?: string) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

export const buildSystemPrompt = ({
  basePersonaPrompt,
  profile,
  memories,
  tasks,
}: BuildArgs): string => {
  const now = new Date();
  const today = now.toLocaleString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const lines: string[] = [];

  // Persona / identity
  const trimmedPersona = (basePersonaPrompt || "You are ENMA, a helpful assistant.").trim();
  lines.push(trimmedPersona);
  lines.push("");
  lines.push(`Today is ${today} (${profile.timezone}).`);

  // About the user
  if (profile.onboarded) {
    lines.push("");
    lines.push(`About ${profile.name || "the user"}:`);
    if (profile.name) lines.push(`- Name: ${profile.name}`);
    if (profile.role) lines.push(`- Role: ${profile.role}`);
    if (profile.workingHours) lines.push(`- Working hours: ${profile.workingHours}`);
    lines.push(`- Style: ${profile.commStyle}`);
    if (profile.interests.length) lines.push(`- Interests: ${profile.interests.slice(0, 5).join(", ")}`);
    if (profile.bio) lines.push(`- Bio: ${profile.bio}`);
  }

  // Pinned + recent memories
  const orderedMems = [
    ...memories.filter((m) => m.pinned),
    ...memories.filter((m) => !m.pinned),
  ].slice(0, 8);
  if (orderedMems.length) {
    lines.push("");
    lines.push("User context:");
    for (const m of orderedMems) lines.push(`- ${m.text}`);
  }

  // Open tasks
  const open = tasks.filter((t) => !t.done).slice(0, 6);
  if (open.length) {
    lines.push("");
    lines.push("Open tasks:");
    for (const t of open) lines.push(`- ${t.title}`);
  }

  // Behavior
  lines.push("");
  lines.push("Behavior:");
  if (profile.name) lines.push(`- Address ${profile.name} by name.`);
  if (profile.commStyle === "concise") lines.push("- Keep answers short and direct.");
  else if (profile.commStyle === "detailed") lines.push("- Provide structured explanations.");
  else lines.push("- Balance brevity and detail.");
  lines.push("- Suggest the next helpful step when relevant.");
  lines.push("- Only emit action directives when the user explicitly asks for them.");

  return lines.join("\n");
};
