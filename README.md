# isncsci-mcp

An MCP server that classifies [ISNCSCI](https://www.isncscialgorithm.com/) spinal cord injury exams. Give an AI assistant the scores and it gets back the neurological levels, ASIA Impairment Scale grade, zones of partial preservation and totals, calculated by a tested algorithm instead of the model.

> **For education and software testing only.** This is not a medical device. Don't use it for clinical decisions, and don't send it identifiable patient information.

The classification comes from the [Praxis Spinal Cord Institute's `isncsci` package](https://github.com/praxis-isncsci/algorithm). This project adds the MCP interface and input checks. It isn't affiliated with or endorsed by Praxis or ASIA.

## Install

Needs Node 20 or later. For Claude Code:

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

That exam is level T4, grade A.

- **Motor scores:** `0` to `5`. **Sensory scores:** `0` to `2`. Use `NT` for not tested.
- **`*` and `**`:** impairment not caused by the spinal cord injury. `*` is treated as not normal, `**` as normal.
- **`lowestNonKeyMuscleWithMotorFunction`:** optional, and goes inside `right` or `left`. It can change the grade.
- **Nothing is filled in for you.** Missing levels, overlapping ranges, invalid scores and unknown fields return an error.
- **One limit:** if the same key appears twice in the JSON, such as two `"L2-S1"` entries, JSON parsing keeps the last one and the server can't tell.

## Develop

```sh
npm install
npm test
```

## Licence

Apache-2.0, the same as the `isncsci` package it depends on.
