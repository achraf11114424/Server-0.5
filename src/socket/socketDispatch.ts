import type Client from '../Client.js'
import {
	dispatchIncomingProtocolV2Envelope,
	isProtocolV2EnvelopeCandidate,
	sendSystemError,
	validateProtocolV2EnvelopeForDirection,
} from '../protocol/v2/index.js'
import { traceServerEvent } from '../runtimeTrace.js'
import type { IncomingActionName } from './socketRouteTypes.js'
import { dispatchIncomingAction } from './socketRoutes.js'

type ParsedIncomingSocketMessage = Record<string, unknown> & { action: string }

type HandleIncomingProtocolMessageResult =
	| { kind: 'handled' }
	| {
			kind: 'invalid'
			errorMessage: string
	  }

const handleIncomingProtocolMessage = (
	message: unknown,
	client: Client,
): HandleIncomingProtocolMessageResult => {
	if (!isProtocolV2EnvelopeCandidate(message)) {
		return {
			kind: 'invalid',
			errorMessage:
				'Only protocol_v2 envelopes and keepAlive utility actions are supported',
		}
	}

	const validated = validateProtocolV2EnvelopeForDirection(
		message,
		'client_to_server',
	)
	if (!validated.ok) {
		return {
			kind: 'invalid',
			errorMessage: `Invalid protocol_v2 message: ${validated.reason}`,
		}
	}

	if (
		dispatchIncomingProtocolV2Envelope(
			validated.envelope,
			validated.descriptor,
			client,
		)
	) {
		return {
			kind: 'handled',
		}
	}

	return {
		kind: 'invalid',
		errorMessage: `Unhandled protocol_v2 route: ${validated.descriptor.family}.${validated.descriptor.action} (${validated.descriptor.schemaId})`,
	}
}

const isSocketMessageObject = (
	message: unknown,
): message is Record<string, unknown> =>
	!!message && typeof message === 'object' && !Array.isArray(message)

const buildIncomingTraceFields = (
	rawMessage: string,
	client: Client,
	parsed?: unknown,
): Record<string, unknown> => {
	const baseFields: Record<string, unknown> = {
		bytes: Buffer.byteLength(rawMessage, 'utf8'),
		clientId: client.id,
		isInMatch: client.isInMatch,
		lobbyCode: client.lobby?.code,
	}

	if (!isSocketMessageObject(parsed)) {
		return baseFields
	}

	return {
		...baseFields,
		action: parsed.action,
		family: parsed.family,
		payload: parsed.payload,
		schemaId: parsed.schemaId,
	}
}

export const handleIncomingSocketMessage = (
	rawMessage: string,
	client: Client,
) => {
	let parsed: unknown
	try {
		parsed = JSON.parse(rawMessage) as unknown
	} catch (error) {
		const failedToParseError = 'Failed to parse message'
		traceServerEvent('socket.incoming_invalid_json', {
			...buildIncomingTraceFields(rawMessage, client),
			error: error instanceof Error ? error.message : String(error),
		})
		console.error(failedToParseError, error)
		sendSystemError(client, failedToParseError)
		return
	}

	try {
		traceServerEvent('socket.incoming', buildIncomingTraceFields(rawMessage, client, parsed))
		const protocolMessage = handleIncomingProtocolMessage(parsed, client)

		if (!isSocketMessageObject(parsed)) {
			traceServerEvent('socket.incoming_rejected', {
				...buildIncomingTraceFields(rawMessage, client, parsed),
				reason:
					protocolMessage.kind === 'invalid'
						? protocolMessage.errorMessage
						: 'Only protocol_v2 envelopes and keepAlive utility actions are supported',
			})
			sendSystemError(
				client,
				protocolMessage.kind === 'invalid'
					? protocolMessage.errorMessage
					: 'Only protocol_v2 envelopes and keepAlive utility actions are supported',
			)
			return
		}

		const message = parsed as ParsedIncomingSocketMessage
		const { action } = message

		if (typeof action !== 'string' || action.length === 0) {
			traceServerEvent('socket.incoming_rejected', {
				...buildIncomingTraceFields(rawMessage, client, parsed),
				reason: 'missing_action',
			})
			sendSystemError(client, 'Failed to parse message')
			return
		}

		if (protocolMessage.kind === 'handled') {
			traceServerEvent('socket.incoming_handled', {
				...buildIncomingTraceFields(rawMessage, client, parsed),
				route: `${String(message.family)}.${String(message.action)}`,
			})
			return
		}

		const isUtilityAction = action === 'keepAlive' || action === 'keepAliveAck'
		if (!isUtilityAction) {
			traceServerEvent('socket.incoming_rejected', {
				...buildIncomingTraceFields(rawMessage, client, parsed),
				reason: protocolMessage.errorMessage,
			})
			sendSystemError(client, protocolMessage.errorMessage, { display: 'log' })
			return
		}

		const utilityHandled = dispatchIncomingAction(
			action as IncomingActionName,
			client,
		)
		if (utilityHandled) {
			traceServerEvent('socket.utility_handled', {
				...buildIncomingTraceFields(rawMessage, client, parsed),
				action,
			})
			return
		}

		traceServerEvent('socket.incoming_rejected', {
			...buildIncomingTraceFields(rawMessage, client, parsed),
			reason: `Unknown action: ${action}`,
		})
		if (!utilityHandled) {
			sendSystemError(client, `Unknown action: ${action}`)
		}
	} catch (error) {
		const failedToHandleError = 'Failed to handle message'
		traceServerEvent('socket.incoming_error', {
			...buildIncomingTraceFields(rawMessage, client, parsed),
			error: error instanceof Error ? error.message : String(error),
		})
		console.error(failedToHandleError, error)
		sendSystemError(client, failedToHandleError)
	}
}
