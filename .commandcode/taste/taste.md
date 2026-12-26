# Taste

## Workflow

- Wants plan-and-commands-first behavior: in "ask mode" only describe the steps and commands to run, make no edits, and wait for explicit approval before applying changes. Confidence: 0.75
- Prefers the assistant to apply file edits (e.g., `app.json`) directly once approved, but only supply the shell commands — especially interactive/credential ones like `eas login`, `eas init`, `eas credentials`, `expo prebuild` — for the user to run in their own terminal rather than executing them. Confidence: 0.65
