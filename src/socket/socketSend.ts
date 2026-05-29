import type { Socket } from 'node:net'
import type { ActionServerToClient } from '../actions.js'
import {
	buildProtocolV2EnvelopeFromAction,
	isUtilityServerAction,
} from '../protocol/v2/index.js'
import type { ProtocolV2Envelope } from '../protocol/v2/index.js'
import { traceServerEvent } from '../runtimeTrace.js'

const REDACTED_LOG_VALUE = '[redacted]'
const MAX_LOG_STRING_LENGTH = 256
const MAX_LOG_OBJECT_DEPTH = 2
const MAX_LOG_OBJECT_KEYS = 16

const SENSITIVE_LOG_KEYS = new Set(['reconnectToken'])
const LARGE_TEXT_LOG_KEYS = new Set([
	'cards',
	'cardData',
	'keys',
	'modHash',
	'reroll_cost_total',
	'reroll_count',
	'vouchers',
])

const summarizeStringForLog = (key: string | undefined, value: string) => {
	if (key && SENSITIVE_LOG_KEYS.has(key)) {
		return REDACTED_LOG_VALUE
	}
	if (key && LARGE_TEXT_LOG_KEYS.has(key)) {
		return `[string:${value.length}]`
	}
	if (value.length > MAX_LOG_STRING_LENGTH) {
		return `${value.slice(0, MAX_LOG_STRING_LENGTH)}...[${value.length} chars]`
	}
	return value
}

const summarizeForLog = (
	value: unknown,
	key?: string,
	depth = 0,
): unknown => {
	if (typeof value === 'string') {
		return summarizeStringForLog(key, value)
	}
	if (typeof value !== 'object' || value === null) {
		return value
	}
	if (Array.isArray(value)) {
		return `[array:${value.length}]`
	}
	if (depth >= MAX_LOG_OBJECT_DEPTH) {
		return '[object]'
	}

	const entries = Object.entries(value)
	const summarized = Object.fromEntries(
		entries
			.slice(0, MAX_LOG_OBJECT_KEYS)
			.map(([entryKey, entryValue]) => [
				entryKey,
				summarizeForLog(entryValue, entryKey, depth + 1),
			]),
	)
	if (entries.length > MAX_LOG_OBJECT_KEYS) {
		summarized._truncatedKeys = entries.length - MAX_LOG_OBJECT_KEYS
	}
	return summarized
}

const summarizePayloadForLog = (payload: Record<string, unknown>) =>
	summarizeForLog(payload) as Record<string, unknown>

const writeSocketMessage = (
	socket: Socket,
	message: Record<string, unknown>,
	logLabel: string,
	logPayload: Record<string, unknown>,
	shouldLog = true,
) => {
	if (!socket || socket.destroyed) {
		return
	}

	if (shouldLog) {
		console.log(
			`${new Date().toISOString()}: Sent ${logLabel} to client: ${JSON.stringify(
				summarizePayloadForLog(logPayload),
			)}`,
		)
		traceServerEvent('socket.outgoing', {
			label: logLabel,
			remoteAddress: socket.remoteAddress,
			remotePort: socket.remotePort,
			payload: logPayload,
		})
	}

	socket.write(`${JSON.stringify(message)}\n`)
}

export const createSocketActionSender =
	(socket: Socket) => (action: ActionServerToClient) => {
		const outgoingMessage = isUtilityServerAction(action.action)
			? action
			: buildProtocolV2EnvelopeFromAction(action)
		const { action: actionName, ...actionArgs } = action
		if (!outgoingMessage) {
			throw new Error(
				`No protocol_v2 descriptor registered for socket action "${actionName}"`,
			)
		}

		writeSocketMessage(
			socket,
			outgoingMessage as Record<string, unknown>,
			`action ${actionName}`,
			actionArgs,
			actionName !== 'keepAlive' && actionName !== 'keepAliveAck',
		)
	}

export const createSocketProtocolV2Sender =
	(socket: Socket) => (envelope: ProtocolV2Envelope) => {
		writeSocketMessage(
			socket,
			envelope as Record<string, unknown>,
			`protocol_v2 ${envelope.family}.${envelope.action}`,
			envelope.payload,
		)
	}
