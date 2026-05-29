import { randomBytes } from 'node:crypto'
import { v4 as uuidv4 } from 'uuid'
import { InsaneInt } from './InsaneInt.js'
import type Lobby from './Lobby.js'
import type { BlindKind, BlindRow } from './actions.js'
import type {
	ClientAddress,
	SendFn,
	SendProtocolV2Fn,
} from './clientStateModel.js'
import { DEFAULT_HANDS_PER_ROUND } from './constants.js'

export type ClientConnectionSection = {
	id: string
	address: ClientAddress
	sendAction: SendFn
	sendProtocolV2: SendProtocolV2Fn
}

export type ClientReconnectSection = {
	reconnectToken: string
	isCached: boolean
}

export type ClientLobbyPresenceSection = {
	username: string
	blindCol: number
	nemesisPlayerId: string | null
	modHash: string
	lobby: Lobby | null
	isReadyLobby: boolean
	team: number | null
	isTeamLocked: boolean
	isOwner: boolean
}

export type ClientMatchPresenceSection = {
	isReady: boolean
	firstReady: boolean
	coopBlindActive: boolean
	skipReadyBlindRow: 'Small' | 'Big' | null
	readyBlindRow: BlindRow | null
	readyBlindKind: BlindKind | null
	readyBlindHandsLeft: number | null
	activeBlindStarted: boolean
	lives: number
	score: InsaneInt
	handsLeft: number
	ante: number
	skips: number
	furthestBlind: number
	reportedMoney: number
	livesBlocker: boolean
	location: string
	isInMatch: boolean
}

export type ClientStateSections = {
	connection: ClientConnectionSection
	reconnect: ClientReconnectSection
	lobbyPresence: ClientLobbyPresenceSection
	matchPresence: ClientMatchPresenceSection
}

export const createClientStateSections = (
	address: ClientAddress,
	sendAction: SendFn,
	sendProtocolV2: SendProtocolV2Fn,
): ClientStateSections => ({
	connection: {
		id: uuidv4(),
		address,
		sendAction,
		sendProtocolV2,
	},
	reconnect: {
		reconnectToken: randomBytes(16).toString('hex'),
		isCached: true,
	},
	lobbyPresence: {
		username: 'Guest',
		blindCol: 1,
		nemesisPlayerId: null,
		modHash: 'NULL',
		lobby: null,
		isReadyLobby: false,
		team: null,
		isTeamLocked: false,
		isOwner: false,
	},
	matchPresence: {
		isReady: false,
		firstReady: false,
		coopBlindActive: false,
		skipReadyBlindRow: null,
		readyBlindRow: null,
		readyBlindKind: null,
		readyBlindHandsLeft: null,
		activeBlindStarted: false,
		lives: 0,
		score: new InsaneInt(0, 0, 0),
		handsLeft: DEFAULT_HANDS_PER_ROUND,
		ante: 1,
		skips: 0,
		furthestBlind: 0,
		reportedMoney: 0,
		livesBlocker: false,
		location: 'loc_selecting',
		isInMatch: false,
	},
})
