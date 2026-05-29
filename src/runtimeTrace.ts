import { appendFileSync, mkdirSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REDACTED_LOG_VALUE = '[redacted]'
const MAX_LOG_STRING_LENGTH = 256
const MAX_LOG_OBJECT_DEPTH = 2
const MAX_LOG_OBJECT_KEYS = 16

const SENSITIVE_LOG_KEYS = new Set([
	'reconnectToken',
	'token',
	'privateKey',
	'private_key',
	'signature',
])
const LARGE_TEXT_LOG_KEYS = new Set([
	'cards',
	'cardData',
	'keys',
	'modHash',
	'rawMessage',
	'reroll_cost_total',
	'reroll_count',
	'vouchers',
])

const moduleDirectory = dirname(fileURLToPath(import.meta.url))

const resolveServerRoot = () => {
	const parentDirectory = dirname(moduleDirectory)
	if (basename(moduleDirectory) === 'src') {
		if (basename(parentDirectory) === 'dist') {
			return dirname(parentDirectory)
		}
		return parentDirectory
	}
	return process.cwd()
}

const DEFAULT_SERVER_LOG_PATH = resolve(
	resolveServerRoot(),
	'logs/server-runtime.log',
)

const isTruthyEnvValue = (value: string | undefined) =>
	['1', 'true', 'yes', 'on'].includes(value?.trim().toLowerCase() ?? '')

export const isRuntimeTraceEnabled = () => process.env.MP_RUNTIME_TRACE === '1'

export const isServerLogEnabled = () =>
	isTruthyEnvValue(process.env.MP_SERVER_LOG)

export const getServerLogPath = () =>
	process.env.MP_SERVER_LOG_PATH
		? resolve(process.env.MP_SERVER_LOG_PATH)
		: DEFAULT_SERVER_LOG_PATH

let serverLogDirectoryReady: string | undefined

const ensureServerLogDirectory = () => {
	const logDirectory = dirname(getServerLogPath())
	if (serverLogDirectoryReady === logDirectory) return

	mkdirSync(logDirectory, { recursive: true })
	serverLogDirectoryReady = logDirectory
}

const writeServerLogLine = (line: string) => {
	if (!isServerLogEnabled()) return

	ensureServerLogDirectory()
	appendFileSync(getServerLogPath(), `${line}\n`, 'utf8')
}

const isSensitiveLogKey = (key: string | undefined): boolean => {
	if (!key) return false
	const normalizedKey = key.toLowerCase()
	return (
		SENSITIVE_LOG_KEYS.has(key) ||
		SENSITIVE_LOG_KEYS.has(normalizedKey) ||
		normalizedKey.endsWith('token')
	)
}

const summarizeStringForLog = (key: string | undefined, value: string) => {
	if (isSensitiveLogKey(key)) {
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
	if (typeof value === 'bigint') {
		return value.toString()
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

export const summarizeFieldsForServerLog = (
	fields: Record<string, unknown>,
): Record<string, unknown> =>
	summarizeForLog(fields) as Record<string, unknown>

const formatRuntimeTraceValue = (value: unknown): string => {
	if (
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	) {
		return String(value)
	}
	if (value === null) return 'null'
	if (value === undefined) return 'undefined'
	return `<${typeof value}>`
}

export const traceRuntimeEvent = (
	event: string,
	fields: Record<string, unknown> = {},
) => {
	if (!isRuntimeTraceEnabled() && !isServerLogEnabled()) return

	const timestamp = new Date().toISOString()
	const details = Object.keys(fields)
		.sort()
		.map((key) => `${key}=${formatRuntimeTraceValue(fields[key])}`)
		.join(' ')
	const suffix = details ? ` ${details}` : ''
	if (isRuntimeTraceEnabled()) {
		console.log(`${timestamp}: [runtime] ${event}${suffix}`)
	}
	writeServerLogLine(
		`${timestamp}: [runtime] ${event} ${JSON.stringify(
			summarizeFieldsForServerLog(fields),
		)}`,
	)
}

export const traceServerEvent = (
	event: string,
	fields: Record<string, unknown> = {},
) => {
	if (!isServerLogEnabled()) return

	writeServerLogLine(
		`${new Date().toISOString()}: [server] ${event} ${JSON.stringify(
			summarizeFieldsForServerLog(fields),
		)}`,
	)
}
