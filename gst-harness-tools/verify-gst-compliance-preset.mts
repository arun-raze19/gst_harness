import { Context } from '@gst-ai/cordis'
import Loader from '@gst-ai/cordis-plugin-loader'
import Include from '@gst-ai/cordis-plugin-include'
import LlmRuntime from '@gst-ai/gsth-llm'
import SessionStore, { SessionId } from '@gst-ai/gsth-session'
import SystemPrompt from '@gst-ai/gsth-system-prompt'
import ToolRuntime from '@gst-ai/gsth-tools'
import AgentRegistry from '@gst-ai/gsth-agent'
import AgentLoop from '@gst-ai/gsth-agent-loop'
import AgentPresets, { mountPreset } from '@gst-ai/gsth-agent-presets'

const ctx = new Context()
ctx.baseUrl = new URL('file:///' + process.cwd().replaceAll(' ', '%20') + '/').href
await ctx.plugin(Loader)
ctx.loader.builtins.include = Include
const { default: Group } = await import('@gst-ai/cordis-plugin-group')
ctx.loader.builtins.group = Group
await ctx.plugin(LlmRuntime)
await ctx.plugin(SessionStore)
await ctx.plugin(SystemPrompt, { persona: '' })
await ctx.plugin(ToolRuntime)
await ctx.plugin(AgentRegistry)
await ctx.plugin(AgentLoop, { agents: [] })
for (const [pkg, cfg] of [
  ['@gst-ai/gsth-subprocess-local', {}],
  ['@gst-ai/gsth-bash-local', { timeoutMs: 60000 }],
  ['@gst-ai/gsth-shell-env', {}],
  ['@gst-ai/gsth-jobs-local', {}],
  ['@gst-ai/gsth-fs-sandbox', {}],
  // host-wide fs backend like the real server bundle: a cwd-scoped
  // '@gst-ai/gsth-fs' cannot read ~/.gsth/skills, so skill-filesystem
  // would list an empty catalog through ctx.fs
  ['@gst-ai/gsth-fs-local', {}],
  ['@gst-ai/gsth-skill', {}],
  ['@gst-ai/gsth-skill-filesystem', { gsthHome: process.env.HOME + '/.gsth' }],
  ['@gst-ai/gsth-goal', {}],
  ['@gst-ai/gsth-web', { searchProvider: 'gst-official' }],
  ['@gst-ai/gsth-user-approval', { policy: 'never' }],
  ['@gst-ai/gsth-token-meter', {}],
  ['@gst-ai/gsth-commands', {}],
  ['@gst-ai/gsth-user-questions', {}],
  ['@gst-ai/gsth-subagent', {}],
  ['@gst-ai/gsth-subagent-spawn-in-process', { providerName: 'spawn' }],
  ['@gst-ai/gsth-subagent-fork-in-process', { providerName: 'fork' }],
] as const) {
  const mod = await import(pkg)
  const plugin = mod.default ?? mod
  try { await ctx.plugin(plugin, cfg as never) } catch (e) { console.log('SVC SKIP:', pkg, String(e).slice(0, 90)) }
}
await ctx.plugin(AgentPresets, { default: 'gst-compliance', roots: [], includeUserRoot: true })

import { assembleContextFor } from '@gst-ai/gsth-agent'
const handle = await ctx.agents.create({
  sessionId: SessionId('mount-check-' + Date.now()),
  setup: async (agentCtx: Context) => {
    const { discoverPresets } = await import('@gst-ai/gsth-agent-presets/src/discovery.ts')
    const roster = await discoverPresets([{ path: '/home/arun/.gsth/.agent-presets', trust: 'user' }])
    const preset = roster.find(p => p.id === 'gst-compliance')
    if (!preset) throw new Error('preset not found')
    await mountPreset(agentCtx, preset)
  },
})
const agent = handle.agent
const tools = ctx.tools.schemas(agent).map(s => s.name).sort()
console.log('MOUNT OK. tools:', tools.join(', '))
const prompt = await ctx.systemPrompt.assemble(assembleContextFor(agent))
// skill registry: the layer skill-filesystem contributes for this preset's sessions
// (list/get take SkillViewOptions; scope selects the viewing agent's layers)
const catalog = await ctx.skills.list({ scope: agent })
const names = catalog.map(s => s.name)
console.log('skill catalog:', names.join(', '))
const ours = catalog.find(s => s.name === 'gst-india-compliance')
if (ours) {
  const def = await ctx.skills.get(ours.name, { scope: agent })
  const text = def?.content ?? ''
  console.log('gst-india-compliance body loaded:', text.includes('gstauto'), '| bytes:', text.length)
  console.log('skill carries monthly cycle:', /monthly cycle/i.test(text))
} else {
  console.log('gst-india-compliance NOT IN CATALOG')
}
const txt = typeof prompt === 'string' ? prompt : JSON.stringify(prompt)
console.log('prompt type:', typeof prompt, '| len:', txt.length)
console.log('persona(gst-automation) in prompt:', txt.includes('gst-automation'))
console.log('guardrail(ARN) in prompt:', txt.includes('ARN'))
console.log('guardrail(OTP) in prompt:', txt.includes('OTP'))
console.log('done')
