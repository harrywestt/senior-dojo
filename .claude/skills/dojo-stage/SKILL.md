---
name: dojo-stage
description: Create a custom Senior Dojo stage on any topic or group of topics Harry names (e.g. "Kafka consumer groups", "Redis + caching patterns", "gRPC vs REST"). Produces a lesson spec in the curriculum's shape and saves it with the dojo engine so it appears in the site's Custom Dojo. Use when the user says /dojo-stage, "make a stage on…", "add a lesson about…", or "create a custom course for…".
---

# Create a custom dojo stage

The Senior Dojo site's **Create a stage** button sends this file to Claude along with the topic. You can also run it directly with `/dojo-stage <topics>`.

## What to produce

One JSON object (the stage spec), the same shape as a lesson in `curriculum/curriculum.json`:

```json
{
  "title": "Kafka consumer groups & rebalancing",
  "short": "Kafka consumer groups",
  "difficulty": 3,
  "theme": "A post-sorting office: each clerk owns certain pigeonholes, and the boss reshuffles desks when someone leaves",
  "onTheJob": ["Lag spikes every deploy because consumers rebalance", "Two services read the same topic and one misses messages"],
  "objectives": ["Explain partition assignment in a group", "Avoid rebalance storms", "Choose commit strategies"],
  "mustCover": ["5-7 precise points a senior must be able to explain and apply"],
  "pitfalls": ["2-3 real mistakes people make in production"],
  "exercise": { "type": "code|sql|diagram|design|match", "prompt": "a hands-on task doable in 10-20 minutes" },
  "interviewQ": "an applied, scenario-based interview question (never 'What is X?')"
}
```

## Rules
- **Exactly two `onTheJob` situations**, each one sentence (under 25 words). The `interviewQ` is one or two sentences (under 40 words).
- **Job-shaped, not definitions.** `onTheJob` contains concrete situations Harry could hit at work this week. `interviewQ` is a scenario.
- **His stack first:** .NET 10 / C# / EF Core / Postgres, Next.js + React 19 + TypeScript, AWS, Terraform, Auth0. Teach the general principle, then apply it to the stack.
- **No employer references.** Never name or invent his company or its products.
- **Several topics, one stage:** if Harry gives more than one topic, make one stage that shows how they interact (e.g. "Redis + caching patterns" covers cache-aside in Redis, eviction, and stampedes). If the topics are too broad for one 20-minute stage, pick the most useful slice and say what you left out in the `title`.
- `difficulty` runs from 1 to 5: 1 is fundamentals, 3 is senior, 5 is staff or deep internals. It decides which map biome the stage appears in.
- `exercise.type` must be one of: code, sql, diagram, design, match. Use `sql` only for queries that make sense against the sandbox (tenants, users, controls, evidence, risks, audit_log).
- British English.

## Saving it (when run as /dojo-stage in Claude Code)
1. Write the spec to `exercises/new-stage.json`.
2. Run `node scripts/dojo.mjs add-stage exercises/new-stage.json`. It validates the spec, gives it an id (`custom-…`) and appends it to `curriculum/custom.json`.
3. Delete `exercises/new-stage.json`, then tell Harry the stage's title and that it's waiting in the Custom Dojo on the map.
