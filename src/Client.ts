import type { InsaneInt } from './InsaneInt.js'
import type { LifeLossReason } from './actionServerMatch.js'
import type Lobby from './Lobby.js'
import type { BlindKind, BlindRow } from './actions.js'
import { loseClientLife, setClientLocation } from './clientState.js'
import {
	createClientStateSections,
	type ClientStateSections,
} from './clientStateSections.js'
import type {
	ClientAddress,
	SendFn,
	SendProtocolV2Fn,
	ServerClientState,
} from './clientStateModel.js'

class Client implements ServerClientState {
	private readonly state: ClientStateSections

	constructor(
		address: ClientAddress,
		send: SendFn,
		sendProtocolV2: SendProtocolV2Fn,
	) {
		this.state = createClientStateSections(address, send, sendProtocolV2)
	}

	get id(): string {
		return this.state.connection.id
	}

	set id(id: string) {
		this.state.connection.id = id
	}

	get address(): ClientAddress {
		return this.state.connection.address
	}

	set address(address: ClientAddress) {
		this.state.connection.address = address
	}

	get sendAction(): SendFn {
		return this.state.connection.sendAction
	}

	set sendAction(sendAction: SendFn) {
		this.state.connection.sendAction = sendAction
	}

	get sendProtocolV2(): SendProtocolV2Fn {
		return this.state.connection.sendProtocolV2
	}

	set sendProtocolV2(sendProtocolV2: SendProtocolV2Fn) {
		this.state.connection.sendProtocolV2 = sendProtocolV2
	}

	get reconnectToken(): string {
		return this.state.reconnect.reconnectToken
	}

	set reconnectToken(reconnectToken: string) {
		this.state.reconnect.reconnectToken = reconnectToken
	}

	get isCached(): boolean {
		return this.state.reconnect.isCached
	}

	set isCached(isCached: boolean) {
		this.state.reconnect.isCached = isCached
	}

	get username(): string {
		return this.state.lobbyPresence.username
	}

	set username(username: string) {
		this.state.lobbyPresence.username = username
	}

	get blindCol(): number {
		return this.state.lobbyPresence.blindCol
	}

	set blindCol(blindCol: number) {
		this.state.lobbyPresence.blindCol = blindCol
	}

	get nemesisPlayerId(): string | null {
		return this.state.lobbyPresence.nemesisPlayerId
	}

	set nemesisPlayerId(nemesisPlayerId: string | null) {
		this.state.lobbyPresence.nemesisPlayerId = nemesisPlayerId
	}

	get modHash(): string {
		return this.state.lobbyPresence.modHash
	}

	set modHash(modHash: string) {
		this.state.lobbyPresence.modHash = modHash
	}

	get lobby(): Lobby | null {
		return this.state.lobbyPresence.lobby
	}

	set lobby(lobby: Lobby | null) {
		this.state.lobbyPresence.lobby = lobby
	}

	get isReadyLobby(): boolean {
		return this.state.lobbyPresence.isReadyLobby
	}

	set isReadyLobby(isReadyLobby: boolean) {
		this.state.lobbyPresence.isReadyLobby = isReadyLobby
	}

	get team(): number | null {
		return this.state.lobbyPresence.team
	}

	set team(team: number | null) {
		this.state.lobbyPresence.team = team
	}

	get isTeamLocked(): boolean {
		return this.state.lobbyPresence.isTeamLocked
	}

	set isTeamLocked(isTeamLocked: boolean) {
		this.state.lobbyPresence.isTeamLocked = isTeamLocked
	}

	get isOwner(): boolean {
		return this.state.lobbyPresence.isOwner
	}

	set isOwner(isOwner: boolean) {
		this.state.lobbyPresence.isOwner = isOwner
	}

	get isReady(): boolean {
		return this.state.matchPresence.isReady
	}

	set isReady(isReady: boolean) {
		this.state.matchPresence.isReady = isReady
	}

	get firstReady(): boolean {
		return this.state.matchPresence.firstReady
	}

	set firstReady(firstReady: boolean) {
		this.state.matchPresence.firstReady = firstReady
	}

	get coopBlindActive(): boolean {
		return this.state.matchPresence.coopBlindActive
	}

	set coopBlindActive(coopBlindActive: boolean) {
		this.state.matchPresence.coopBlindActive = coopBlindActive
	}

	get skipReadyBlindRow(): 'Small' | 'Big' | null {
		return this.state.matchPresence.skipReadyBlindRow
	}

	set skipReadyBlindRow(skipReadyBlindRow: 'Small' | 'Big' | null) {
		this.state.matchPresence.skipReadyBlindRow = skipReadyBlindRow
	}

	get readyBlindRow(): BlindRow | null {
		return this.state.matchPresence.readyBlindRow
	}

	set readyBlindRow(readyBlindRow: BlindRow | null) {
		this.state.matchPresence.readyBlindRow = readyBlindRow
	}

	get readyBlindKind(): BlindKind | null {
		return this.state.matchPresence.readyBlindKind
	}

	set readyBlindKind(readyBlindKind: BlindKind | null) {
		this.state.matchPresence.readyBlindKind = readyBlindKind
	}

	get readyBlindHandsLeft(): number | null {
		return this.state.matchPresence.readyBlindHandsLeft
	}

	set readyBlindHandsLeft(readyBlindHandsLeft: number | null) {
		this.state.matchPresence.readyBlindHandsLeft = readyBlindHandsLeft
	}

	get activeBlindStarted(): boolean {
		return this.state.matchPresence.activeBlindStarted
	}

	set activeBlindStarted(activeBlindStarted: boolean) {
		this.state.matchPresence.activeBlindStarted = activeBlindStarted
	}

	get lives(): number {
		return this.state.matchPresence.lives
	}

	set lives(lives: number) {
		this.state.matchPresence.lives = lives
	}

	get score(): InsaneInt {
		return this.state.matchPresence.score
	}

	set score(score: InsaneInt) {
		this.state.matchPresence.score = score
	}

	get handsLeft(): number {
		return this.state.matchPresence.handsLeft
	}

	set handsLeft(handsLeft: number) {
		this.state.matchPresence.handsLeft = handsLeft
	}

	get ante(): number {
		return this.state.matchPresence.ante
	}

	set ante(ante: number) {
		this.state.matchPresence.ante = ante
	}

	get skips(): number {
		return this.state.matchPresence.skips
	}

	set skips(skips: number) {
		this.state.matchPresence.skips = skips
	}

	get furthestBlind(): number {
		return this.state.matchPresence.furthestBlind
	}

	set furthestBlind(furthestBlind: number) {
		this.state.matchPresence.furthestBlind = furthestBlind
	}

	get reportedMoney(): number {
		return this.state.matchPresence.reportedMoney
	}

	set reportedMoney(reportedMoney: number) {
		this.state.matchPresence.reportedMoney = reportedMoney
	}

	get livesBlocker(): boolean {
		return this.state.matchPresence.livesBlocker
	}

	set livesBlocker(livesBlocker: boolean) {
		this.state.matchPresence.livesBlocker = livesBlocker
	}

	get location(): string {
		return this.state.matchPresence.location
	}

	set location(location: string) {
		this.state.matchPresence.location = location
	}

	get isInMatch(): boolean {
		return this.state.matchPresence.isInMatch
	}

	set isInMatch(isInMatch: boolean) {
		this.state.matchPresence.isInMatch = isInMatch
	}

	setLocation = (location: string) => {
		setClientLocation(this, location)
	}

	setLobby = (lobby: Lobby | null) => {
		this.lobby = lobby
	}

	loseLife = (reason?: LifeLossReason) => {
		loseClientLife(this, reason)
	}
}

export default Client
