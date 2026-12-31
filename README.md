# isncsci-mcp

An MCP server that classifies [ISNCSCI](https://www.isncscialgorithm.com/) spinal cord injury exams. Give an AI assistant the scores and it gets back the neurological levels, ASIA Impairment Scale grade, zones of partial preservation and totals, calculated by a tested algorithm instead of the model.

**[Try it in your browser](https://williamblake.dev/isncsci)**, with nothing to install.

> **For education and software testing only.** This is not a medical device. Don't use it for clinical decisions, and don't send it identifiable patient information.

The classification comes from the [Praxis Spinal Cord Institute's `isncsci` package](https://github.com/praxis-isncsci/algorithm). This project adds the MCP interface and input checks. It isn't affiliated with or endorsed by Praxis or ASIA.

## Install

Published on npm as [`isncsci-mcp`](https://www.npmjs.com/package/isncsci-mcp). Needs Node 20 or later. For Claude Code:

```sh
claude mcp add isncsci -- npx -y isncsci-mcp
```

For clients that use a JSON config:

```json
{
  "mcpServers": {
    "isncsci": { "command": "npx", "args": ["-y", "isncsci-mcp"] }
  }
}
```

The server runs locally over stdio and makes no network requests. Your AI client still sends the conversation to its model provider.

It's also [listed on Glama](https://glama.ai/mcp/servers/williamblakedev/isncsci-mcp), where you can browse the tool and its quality score, or test it with [MCP Inspector](https://glama.ai/mcp/inspector) before installing.

It's on [Serverdex](https://serverdex.io/server/io-github-williamblakedev-isncsci-mcp) too.

## The tool

`classify_exam` takes a whole exam. Scores can be given per level or as ranges:

```json
{
  "right": {
    "motor": { "C5-T1": "5", "L2-S1": "0" },
    "lightTouch": { "C2-T4": "2", "T5-S4_5": "0" },
    "pinPrick": { "C2-T4": "2", "T5-S4_5": "0" }
  },
  "left": {
    "motor": { "C5-T1": "5", "L2-S1": "0" },
    "lightTouch": { "C2-T4": "2", "T5-S4_5": "0" },
    "pinPrick": { "C2-T4": "2", "T5-S4_5": "0" }
  },
  "voluntaryAnalContraction": "No",
  "deepAnalPressure": "No"
}
```

That exam is level T4, grade A. Each result also names the algorithm version that produced it.

- **Motor scores:** `0` to `5`. **Sensory scores:** `0` to `2`. Use `NT` for not tested.
- **`*` and `**`:** impairment not caused by the spinal cord injury. `*` is treated as not normal, `**` as normal.
- **`lowestNonKeyMuscleWithMotorFunction`:** optional, and goes inside `right` or `left`. It can change the grade.
- **Nothing is filled in for you.** Missing levels, overlapping ranges, invalid scores and unknown fields return an error.
- **One limit:** if the same key appears twice in the JSON, such as two `"L2-S1"` entries, JSON parsing keeps the last one and the server can't tell.

## Algorithm version

This server uses exactly `isncsci` 2.0.6, the latest release. It's pinned so a new release can't change results unnoticed.

Praxis's unreleased code gives a different motor zone of partial preservation for some exams. In a comparison of 366,877 generated exams, 206 differed, and only in that field. Whether the change is intended is an open question in [praxis-isncsci/algorithm#54](https://github.com/praxis-isncsci/algorithm/issues/54).

To compare two builds yourself, use `scripts/compare-versions.mjs`. Its exams are seeded, so a run can be repeated.

## Develop

```sh
npm install
npm test
npm run build:demo
```

The last command writes the browser demo to `demo/dist/index.html`, a single file for williamblake.dev, which serves its fonts and light images. The classifier runs in the browser and sends no scores anywhere.

## Licence

Apache-2.0, the same as the `isncsci` package it depends on.

## Author

Made by [William Blake](https://williamblake.dev) ([@williamblakedev](https://github.com/williamblakedev)), a software engineer in Auckland, New Zealand. How I built it: [Building an MCP server for spinal cord injury exams](https://williamblake.dev/writing/isncsci-mcp-server).
