import type Client from './Client.js'
import type {
	ActionHandlerArgs,
	ActionReadySkipBlind,
} from './actions.js'
import {
	getLobbyActivePlayers,
	getLobbyActiveTeamPlayers,
} from './lobbyPlayerState/queries.js'
import {
	clearPendingBlindReadyState,
	clearPlayerReadyToSkipBlind,
	markPlayerReadyToSkipBlind,
} from './playerState.js'
import { sendTeamServerAction } from './protocol/v2/index.js'

export const readySkipBlindAction = (
	{ blindRow }: ActionHandlerArgs<ActionReadySkipBlind>,
	client: Client,
) => {
	const lobby = client.lobby
	if (!lobby || (lobby.lobbyType !== 'teams' && lobby.gameMode !== 'coop')) return
	if (!client.isInMatch) return
	if (blindRow !== 'Small' && blindRow !== 'Big') return

	markPlayerReadyToSkipBlind(client, blindRow)

	const players =
		lobby.gameMode === 'coop'
			? getLobbyActivePlayers(lobby)
			: getLobbyActiveTeamPlayers(lobby, client.team ?? 1)
	if (players.length === 0) return

	const allReadyToSkip = players.every(
		(player) => player.skipReadyBlindRow === blindRow,
	)
	if (!allReadyToSkip) return

	for (const player of players) {
		clearPendingBlindReadyState(player)
	}

	for (const player of players) {
		sendTeamServerAction(player, { action: 'teamSkipBlind', blindRow })
	}
}

export const unreadySkipBlindAction = (client: Client) => {
	if (client.lobby?.isInGame && !client.isInMatch) {
		return
	}
	clearPlayerReadyToSkipBlind(client)
}
