# gst-harness integration tools


Helper scripts for the GST Compliance agent preset (`~/.gsth/.agent-presets/gst-compliance`).

## Layout

```
gst-harness-tools/
  install.sh                                  (re)install preset + skill into ~/.gsth, then verify
  verify-preset.sh                            mount verification (clean process, leaves harness repo untouched)
  verify-gst-compliance-preset.mts            the verification script verify-preset.sh runs
  agent-presets/gst-compliance/               canonical preset (composition + metadata)
  skills/gst-india-compliance/                canonical skill (SKILL.md + PORTAL-GUIDE.md)
```

The canonical copies here are the source of truth; `install.sh` copies
them into `~/.gsth/.agent-presets/` and `~/.gsth/skills/` (both are
discovered live by the running web server - no restart needed) and then
re-runs the mount verification. Edit here, install, verify.

## Default preset

`home-patch.cordis.patch.yml` makes **gst-compliance** this deployment's
default agent preset (any other preset stays selectable). `install.sh`
copies it to `~/.gsth/cordis.patch.yml` only when absent (never
overwrites your own home patch); a `gsth web` restart applies it. Live
confirmation: `agentPreset.list` reports `gst-compliance isDefault: true`.

## Disaster recovery (verified drill)

Wiped `~/.gsth/.agent-presets/gst-compliance` and
`~/.gsth/skills/gst-india-compliance`, then ran `./install.sh`:

- preset reinstalled, mount re-verified (17 tools, guardrails in prompt)
- running web server re-listed the preset (live discovery, no restart)
- skill layer re-attached (skill.list shows gst-india-compliance)

Everything needed to rebuild the AI layer is in this directory (and
this directory is tracked in the workspace git repo).

## verify-gst-compliance-preset.mts

Proves the preset mounts: boots a minimal harness context (loader, LLM runtime,
session store, tool registry, agent registry, and the host-plane services the
preset consumes), mounts the preset through the REAL `mountPreset()` path,
then prints the session's live tool list and confirms the persona + legal
guardrails made it into the assembled system prompt.

Run from the agent-presets package dir (workspace package resolution):

```sh
export PATH="$HOME/.local/node-official/bin:$PATH"
cd "GST HARNESS/gst-harness/packages/preset/agent-presets"
cp ../../../../gst-harness-tools/verify-gst-compliance-preset.mts ./verify.tmp.mts
node --import tsx/esm ./verify.tmp.mts
rm -f ./verify.tmp.mts
```

Expected output ends with:

```
MOUNT OK. tools: ask_user_question, bash, create_goal, edit, exit_plan_mode, get_goal, glob, grep, job_kill, job_list, job_output, read, skill, todo_write, update_goal, web_search, write
persona(gst-automation) in prompt: true
guardrail(ARN) in prompt: true
guardrail(OTP) in prompt: true
```

(The copy into the package dir is required: pnpm workspaces resolve `@gst-ai/*`
bare specifiers from package-local `node_modules` links, not the repo root.)
