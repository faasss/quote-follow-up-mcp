# Quote Follow-Up

Plan Day 2, Day 5 and Day 9 follow-ups for quotes you have sent, so none
of them go quiet just because you forgot to check back.

## Tools

- `plan_quote_followups` — client name + sent date → the three follow-up
  dates, each marked upcoming, due today, or overdue.
- `draft_followup_message` — a copy-ready message for the Day 2, 5 or 9
  step, in a short, standard or formal tone.
- `check_due_followups` — a list of sent quotes grouped into due today,
  overdue and upcoming.

## Privacy

Stateless and local: no files read or written, no network requests, no
keys or accounts. Client names and amounts are handled inside a single
call and never stored.

## Run

```bash
node server.mjs
```

Or with Docker:

```bash
docker build -t quote-follow-up-mcp .
docker run -i quote-follow-up-mcp
```

## More tools

- Free quote, invoice and follow-up tools: https://faasss.github.io/faasss/tools/
- Template pack with scripts and sheets: https://faasss.gumroad.com/l/ghjuw

## License

MIT

## Glama

[![faasss/quote-follow-up-mcp MCP server](https://glama.ai/mcp/servers/faasss/quote-follow-up-mcp/badges/score.svg)](https://glama.ai/mcp/servers/faasss/quote-follow-up-mcp)

