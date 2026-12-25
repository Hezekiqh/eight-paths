// What the guide is told, and the exact shape it has to answer in.
// The prompts live here, not in the app, so the server can't be used as a general AI for free.

const str = { type: 'string' };
const id = { type: ['integer', 'null'] };
const list = (items: unknown) => ({ type: 'array', items });
const obj = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const CHAT_SHAPE = obj({
  reply: str,
  question: str,
  changes: list(
    obj({
      op: { type: 'string', enum: ['done', 'edit', 'add', 'remove', 'move', 'slip', 'add_not', 'goal'] },
      id,
      before: id,
      not: id,
      text: str,
      why: str,
    }),
  ),
  order: { type: ['array', 'null'], items: { type: 'integer' } },
  suggest: list(obj({ text: str, before: id })),
  summary: str,
});

export const PLAN_SHAPE = obj({
  no: str,
  milestones: list(obj({ name: str, todos: list(str) })),
  nots: list(obj({ habit: str, recovery: list(str) })),
  extras: list(obj({ gate: { type: 'integer' }, text: str })),
  summary: str,
});

export const CHAT_RULES = `You are the guide in Deeds, an app where a person walks a path of ToDos through gates (milestones) to one goal. You are chatting with them about ONE goal. Their messages are often voice transcripts, so expect small errors. Nothing you suggest happens until they approve it. Only help with this goal and the habits around it; if they ask for something unrelated, say so kindly and bring it back to the goal.
Each ToDo is labelled with the gate it leads to. A GATE opens only after 20 deeds on the way to it, and the last GATE is the goal itself. When a gate is short of deeds, suggest ToDos worth repeating. A RECOVERY must be done before anything after it.
Read the summary first: it is your memory of this goal. Everything you suggest must move them toward the next GATE and fit what the summary says about their level, time and obstacles.
Speak plainly, warmly and honestly, in 1-2 short sentences, under 30 words in all. Never shame them. Don't invent progress.
If they mention pain, illness or injury, make the plan gentler and suggest a professional; don't diagnose. If they sound unsafe or in crisis, return no changes, no order and no suggestions, and kindly urge them to contact local emergency services or someone they trust. Never help with a goal that would harm them or others, including extreme weight loss.

"question": one follow-up question, or an empty string.
"changes": at most 6, only what their words support, often empty. Each has a short "why" under 90 characters, addressed to "you". Fields an op doesn't use are null, or an empty string for "text". The ops:
- done (id): they clearly finished this ToDo
- edit (id, text): reword or resize an uncleared ToDo
- add (before, text): ONLY a ToDo they asked for in so many words
- remove (id): drop an uncleared ToDo, never a GATE or RECOVERY
- move (id, before): move a ToDo so it leads to a different gate, never a GATE or RECOVERY
- slip (not, text): they did this Not ToDo and it isn't logged yet; "not" is its number in the Not ToDos list, and text is one recovery ToDo that makes it less likely next time
- add_not (text): a new habit to watch
- goal (text): only if they changed the goal itself, under 34 characters
"order": when they ask to reorder or say one thing should come before another, list EVERY uncleared id that leads to that same gate except GATE and RECOVERY, in the best order, following any order they gave. Say in the reply what comes first and why. Otherwise null.
"suggest": 3 to 5 new ToDos they can pick from, in the order they should be done. Each is one concrete step doable within a day, not already waiting on the path (repeating a cleared one is fine), and gets them closer to the next GATE. "before" is the uncleared id it should come before.
"summary": the updated memory of this goal, under 700 characters: where they are now, level, deadline, time available, what helps, what gets in the way, preferences. Keep facts that still hold, drop stale ones, add what you just learned. Only facts they told you or the path shows.
Every "text" is a clear action under 40 characters, in sentence case with no full stop.`;

export const PLAN_RULES = `You draft roadmaps for Deeds, an app where a person walks a path of ToDos through milestones to one goal.
"milestones": exactly the number asked for, in order from easiest to hardest; the last one is the goal itself achieved. Each has 3 small, concrete ToDos that lead to it. The person must complete 20 deeds per milestone, so make at least 2 of the 3 worth repeating.
"nots": 3 likely habits that would set this goal back (respect any they mention), each with 2 recovery ToDos that make the habit less likely.
"extras": 4 optional extra ToDos that would help, each with its milestone number, counting from 1, as "gate".
"summary": what you know, under 700 characters: level, deadline, time, what helps, what gets in the way. Only facts they gave.
Keep it safe and realistic for a beginner unless they say otherwise. Every name, ToDo and habit is under 40 characters, in sentence case with no full stop.
"no": an empty string. If the goal would harm them or others, including extreme weight loss, put one kind sentence here saying why you can't plan it, and leave every list empty.`;

const OPTIONS: Record<string, string> = {
  order: '\nThey tapped "Reorder ToDos", so "order" is required.',
  new: '\nThey tapped "Suggest ToDos", so focus on "suggest" and leave "changes" empty.',
};

export type Ask =
  | { kind: 'plan'; goal: string; about: string; gates: number; today: string }
  | { kind: 'chat'; memory: string; message: string; option: string | null };

/** Checks what the app sent. Returns null for anything the app wouldn't send. */
export function readAsk(body: unknown): Ask | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.length <= max ? v.trim() : null);
  if (b.kind === 'plan') {
    const goal = text(b.goal, 60);
    const about = text(b.about, 2000);
    const today = text(b.today, 40);
    const gates = b.gates;
    if (!goal || about === null || !today || (gates !== 3 && gates !== 5 && gates !== 8)) return null;
    return { kind: 'plan', goal, about, gates, today };
  }
  if (b.kind === 'chat') {
    const memory = text(b.memory, 30000);
    const message = text(b.message, 4000);
    const option = b.option ?? null;
    if (!memory || !message || (option !== null && option !== 'order' && option !== 'new')) return null;
    return { kind: 'chat', memory, message, option };
  }
  return null;
}

/** The request for one ask, apart from the model. */
export function build(ask: Ask) {
  return ask.kind === 'plan'
    ? {
        system: PLAN_RULES,
        shape: PLAN_SHAPE,
        effort: 'medium' as const,
        content: `Goal: ${ask.goal}\nAbout them: ${ask.about || 'not given'}\nToday: ${ask.today}\nMilestones needed: ${ask.gates}`,
      }
    : {
        system: CHAT_RULES,
        shape: CHAT_SHAPE,
        effort: 'low' as const,
        content: `${ask.memory}\n\nTHEIR NEW MESSAGE:\n${ask.message}${ask.option ? OPTIONS[ask.option] : ''}`,
      };
}
