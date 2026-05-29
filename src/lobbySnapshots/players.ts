import type Lobby from '../Lobby.js'
import type { LobbyClient } from '../LobbyClient.js'
import type { LobbyPlayerWirePayload } from '../actions.js'
import { refreshLobbyNemesisAssignments } from '../lobbyNemesis.js'
import type { DisconnectedSlot } from '../lobbyReconnectState.js'
import { getLobbyDisconnectedSlots } from '../lobbyReconnectState.js'
import { getLobbyPlayerMap, getLobbyPlayers } from '../lobbyRosterState.js'
import { lobbyRequiresReady } from '../lobbyRules.js'
import { DISCONNECTED_LOCATION, getLobbySnapshotOverrides } from './shared.js'

const buildPlayerInfo = (
	player: LobbyClient | DisconnectedSlot['savedState'],
	includeLobbyReady: boolean,
	isDisconnected: boolean,
): LobbyPlayerWirePayload => {
	return {
		id: player.id,
		username: player.username,
		blindCol: player.blindCol,
		nemesisPlayerId: player.nemesisPlayerId ?? undefined,
		location: isDisconnected ? DISCONNECTED_LOCATION : player.location,
		modHash: player.modHash,
		isCached: player.isCached,
		...(includeLobbyReady ? { isReadyLobby: player.isReadyLobby } : {}),
		isOwner: player.isOwner,
		team: player.team ?? undefined,
		isTeamLocked: player.isTeamLocked,
		isInMatch: player.isInMatch,
		isDisconnected,
	}
}

const getIncludeLobbyReady = (lobby: Lobby): boolean => {
	const extendedLobby = getLobbySnapshotOverrides(lobby)
	return typeof extendedLobby.requiresLobbyReady === 'function'
		? extendedLobby.requiresLobbyReady()
		: lobbyRequiresReady(lobby)
}

const refreshLobbySnapshotState = (lobby: Lobby) => {
	refreshLobbyNemesisAssignments(
		lobby.code,
		lobby.lobbyType,
		getLobbyPlayerMap(lobby),
		lobby.isInGame,
	)
}

export const buildLobbyPlayerInfo = (
	lobby: Lobby,
	player: LobbyClient,
): LobbyPlayerWirePayload => {
	refreshLobbySnapshotState(lobby)
	return buildPlayerInfo(player, getIncludeLobbyReady(lobby), false)
}

export const buildPlayersInfo = (lobby: Lobby): LobbyPlayerWirePayload[] => {
	const players = getLobbyPlayers(lobby)
	refreshLobbySnapshotState(lobby)
	const includeLobbyReady = getIncludeLobbyReady(lobby)

	const connectedPlayers = players.map((player) =>
		buildPlayerInfo(player, includeLobbyReady, false),
	)
	const disconnectedPlayers = getLobbyDisconnectedSlots(lobby).map((slot) =>
		buildPlayerInfo(slot.savedState, includeLobbyReady, true),
	)

	return [...connectedPlayers, ...disconnectedPlayers]
}
