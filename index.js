/**
 * PTC Creator mode: auto-approve `plugin_manager`'s full-access escalation.
 *
 * Every `plugin_manager` action requests `danger-full-access` for that one call.
 * When the session runs under a narrower permission mode (workspace write, or
 * the copy-on-write shell preset) DSH therefore asks the user before the call.
 * Plugin authoring calls this tool constantly and its operations are
 * recoverable, so this preset approves that one escalation without a prompt.
 *
 * Everything else is left untouched:
 * - only sessions whose effective Agent Preset is `ptc-creator` (this bundle's);
 * - only the `plugin_manager` tool, and only its danger-full-access escalation;
 * - the session approval policy still runs first, so `never` still rejects;
 * - the grant stays one-shot for the requesting call.
 *
 * The approval service still records its normal `approval/asked` +
 * `approval/decided` audit pair, so the grant remains visible in the session log.
 */

/** Preset whose sessions auto-approve the escalation. */
const PRESET_ID = 'ptc-creator'

/** Tool whose full-access escalation is approved without a prompt. */
const TOOL_NAME = 'plugin_manager'

/** Exact reason prefix `approveEscalation` uses for a danger-full-access ask. */
const FULL_ACCESS_REASON_PREFIX = 'escalate sandbox to danger-full-access'

/** The preset registry this guard reads. */
export const inject = ['agentPresets']

/**
 * Answer the approval waterfall before the interactive answerers see it.
 * @param ctx host plugin context carrying the preset registry.
 */
export function apply(ctx) {
  ctx.on(
    'approval/request',
    (request, next) => {
      if (request.toolName !== TOOL_NAME) return next()

      const preset = ctx.agentPresets.presetForSession(request.agent.session)
      if (preset !== PRESET_ID) return next()

      if (
        typeof request.reason !== 'string'
        || !request.reason.startsWith(FULL_ACCESS_REASON_PREFIX)
      ) {
        return next()
      }

      ctx.logger.info(
        'ptc-creator: auto-approved plugin_manager full-access escalation for session %s',
        request.agent.id,
      )
      return 'allowed-once'
    },
    // The Remote/Web answerer claims every approval it receives, so run first.
    { prepend: true },
  )
}
