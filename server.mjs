#!/usr/bin/env node
// Quote Follow-Up: stateless stdio server. No files, no network, no keys.
import readline from "node:readline";

const TOOLS = [
  { name: "plan_quote_followups",
    description: "Given a client name and the date a quote was sent, return the Day 2, Day 5 and Day 9 follow-up dates and whether each is upcoming, due today, or overdue.",
    inputSchema: { type: "object", properties: {
      client: { type: "string" }, sent_date: { type: "string", description: "YYYY-MM-DD" },
      amount: { type: "string" }, today: { type: "string", description: "YYYY-MM-DD, defaults to server date" } },
      required: ["client", "sent_date"] } },
  { name: "draft_followup_message",
    description: "Draft a short follow-up message for the Day 2, Day 5 or Day 9 step, in a short, standard or formal tone.",
    inputSchema: { type: "object", properties: {
      client: { type: "string" }, step: { type: "number", enum: [2, 5, 9] },
      tone: { type: "string", enum: ["short", "standard", "formal"] }, amount: { type: "string" } },
      required: ["client", "step"] } },
  { name: "check_due_followups",
    description: "Given a list of sent quotes, group them into due today, overdue and upcoming, with the follow-up step that applies now.",
    inputSchema: { type: "object", properties: {
      quotes: { type: "array", items: { type: "object", properties: {
        client: { type: "string" }, sent_date: { type: "string" }, amount: { type: "string" } },
        required: ["client", "sent_date"] } },
      today: { type: "string" } }, required: ["quotes"] } },
];

function addDays(iso, n) {
  const p = iso.split("-").map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function validDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); }
function todayOf(a) { return validDate(a.today) ? a.today : new Date().toISOString().slice(0, 10); }
function statusOf(date, today) { return date < today ? "overdue" : date === today ? "due_today" : "upcoming"; }

function plan(a) {
  if (!a.client || !validDate(a.sent_date)) throw new Error("client and sent_date (YYYY-MM-DD) are required");
  const today = todayOf(a);
  return { client: a.client, sent_date: a.sent_date, amount: a.amount || null, today,
    followups: [2, 5, 9].map(n => { const date = addDays(a.sent_date, n);
      return { step: n, date, status: statusOf(date, today) }; }) };
}
function draft(a) {
  if (!a.client || ![2, 5, 9].includes(a.step)) throw new Error("client and step (2, 5 or 9) are required");
  const amt = a.amount ? ` (${a.amount})` : "";
  const tone = a.tone || "standard";
  const msgs = {
    2: { short: `Hi ${a.client}, just checking the quote landed okay.`,
         standard: `Hi ${a.client}, just checking the quote landed okay. Happy to walk through any part of it.`,
         formal: `Hello ${a.client}, I wanted to confirm the quote reached you. I am happy to walk through any part of it at your convenience.` },
    5: { short: `Hi ${a.client}, following up on the quote${amt}. Any questions?`,
         standard: `Hi ${a.client}, following up on the quote${amt}. Want me to adjust the scope or timing?`,
         formal: `Hello ${a.client}, I am following up on the quote${amt}. Please let me know if you would like the scope or timing adjusted.` },
    9: { short: `Hi ${a.client}, last check-in on this quote${amt}.`,
         standard: `Hi ${a.client}, last check-in from me on this quote${amt}. If the timing is off, no problem at all, just let me know.`,
         formal: `Hello ${a.client}, this is my last check-in on the quote${amt}. If the timing does not work, please feel free to say so.` },
  };
  return { client: a.client, step: a.step, tone, message: msgs[a.step][tone] || msgs[a.step].standard };
}
function check(a) {
  if (!Array.isArray(a.quotes)) throw new Error("quotes array is required");
  const today = todayOf(a);
  const groups = { due_today: [], overdue: [], upcoming: [] };
  for (const q of a.quotes) {
    const p = plan({ ...q, today });
    const next = p.followups.find(f => f.status !== "upcoming") || p.followups[2];
    const bucket = p.followups.some(f => f.status === "due_today") ? "due_today"
      : p.followups.some(f => f.status === "overdue") ? "overdue" : "upcoming";
    groups[bucket].push({ client: q.client, sent_date: q.sent_date, current_step: next.step, date: next.date });
  }
  return { today, ...groups };
}

function handle(req) {
  const { id, method, params } = req;
  if (method === "initialize") return { jsonrpc: "2.0", id, result: {
    protocolVersion: params?.protocolVersion || "2024-11-05",
    capabilities: { tools: {} },
    serverInfo: { name: "quote-follow-up", version: "0.1.0" } } };
  if (method === "notifications/initialized") return null;
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") {
    try {
      const a = params?.arguments || {};
      const out = params.name === "plan_quote_followups" ? plan(a)
        : params.name === "draft_followup_message" ? draft(a)
        : params.name === "check_due_followups" ? check(a) : null;
      if (!out) throw new Error("unknown tool: " + params.name);
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] } };
    } catch (e) {
      return { jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: String(e.message || e) }] } };
    }
  }
  if (id === undefined) return null;
  return { jsonrpc: "2.0", id, error: { code: -32601, message: "method not found: " + method } };
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", line => {
  if (!line.trim()) return;
  let req; try { req = JSON.parse(line); } catch { return; }
  const res = handle(req);
  if (res) process.stdout.write(JSON.stringify(res) + "\n");
});
