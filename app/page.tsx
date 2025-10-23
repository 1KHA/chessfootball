"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Team = "A" | "B"
type PieceType = "pawn" | "goalkeeper"

interface Piece {
  id: string
  team: Team
  type: PieceType
  x: number
  y: number
}

interface Position {
  x: number
  y: number
}

interface GameState {
  pieces: Piece[]
  ball: Position
  currentTeam: Team
  score: { A: number; B: number }
  selectedPiece: string | null
  movedPieces: string[]
  playersToMove: number
  hasBall: string | null
  gameLog: string[]
}

const BOARD_WIDTH = 15
const BOARD_HEIGHT = 9

export default function ChessBallGame() {
  const [mounted, setMounted] = useState(false)
  const [gameState, setGameState] = useState<GameState>(() => {
    // Initialize with a deterministic state for SSR
    const pieces: Piece[] = [
      // Team A (Blue) - Left side
      { id: "A-P1", team: "A", type: "pawn", x: 3, y: 3 },
      { id: "A-P2", team: "A", type: "pawn", x: 7, y: 5 },
      { id: "A-P3", team: "A", type: "pawn", x: 3, y: 5 },
      { id: "A-P4", team: "A", type: "pawn", x: 3, y: 7 },
      { id: "A-GK", team: "A", type: "goalkeeper", x: 1, y: 5 },
      { id: "B-P1", team: "B", type: "pawn", x: 12, y: 3 },
      { id: "B-P2", team: "B", type: "pawn", x: 12, y: 5 },
      { id: "B-P3", team: "B", type: "pawn", x: 9, y: 5 },
      { id: "B-P4", team: "B", type: "pawn", x: 12, y: 7 },
      { id: "B-GK", team: "B", type: "goalkeeper", x: 15, y: 5 },
    ]
    
    return {
      pieces,
      ball: { x: 8, y: 5 },
      currentTeam: "A", // Always start with A for SSR
      score: { A: 0, B: 0 },
      selectedPiece: null,
      movedPieces: [],
      playersToMove: 2,
      hasBall: null,
      gameLog: [`Team A starts first!`],
    }
  })
  const [validMoves, setValidMoves] = useState<Position[]>([])
  const [ballKickTargets, setBallKickTargets] = useState<Position[]>([])
  const [showGoalAnimation, setShowGoalAnimation] = useState(false)
  const [goalTeam, setGoalTeam] = useState<Team | null>(null)

  // Randomize starting team on client mount
  useEffect(() => {
    setMounted(true)
    const firstTeam: Team = Math.random() > 0.5 ? "A" : "B"
    if (firstTeam !== gameState.currentTeam) {
      setGameState(prev => ({
        ...prev,
        currentTeam: firstTeam,
        gameLog: [`Team ${firstTeam} starts first!`]
      }))
    }
  }, [])

  function initializeGame(): GameState {
    const pieces: Piece[] = [
      // Team A (Blue) - Left side
      { id: "A-P1", team: "A", type: "pawn", x: 3, y: 3 },
      { id: "A-P2", team: "A", type: "pawn", x: 7, y: 5 },
      { id: "A-P3", team: "A", type: "pawn", x: 3, y: 5 },
      { id: "A-P4", team: "A", type: "pawn", x: 3, y: 7 },
      { id: "A-GK", team: "A", type: "goalkeeper", x: 1, y: 5 },

      // Team B (Red) - Right side
      { id: "B-P1", team: "B", type: "pawn", x: 12, y: 3 },
      { id: "B-P2", team: "B", type: "pawn", x: 12, y: 5 },
      { id: "B-P3", team: "B", type: "pawn", x: 9, y: 5 },
      { id: "B-P4", team: "B", type: "pawn", x: 12, y: 7 },
      { id: "B-GK", team: "B", type: "goalkeeper", x: 15, y: 5 },
    ]

    const firstTeam: Team = Math.random() > 0.5 ? "A" : "B"

    return {
      pieces,
      ball: { x: 8, y: 5 },
      currentTeam: firstTeam,
      score: { A: 0, B: 0 },
      selectedPiece: null,
      movedPieces: [],
      playersToMove: 2,
      hasBall: null,
      gameLog: [`Team ${firstTeam} starts first!`],
    }
  }

  function calculateValidMoves(piece: Piece): Position[] {
    const moves: Position[] = []
    const directions = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: -1 },
      { dx: -1, dy: 1 },
      { dx: -1, dy: -1 },
    ]

    const maxDistance = piece.type === "goalkeeper" ? 3 : 8

    for (const dir of directions) {
      for (let dist = 1; dist <= maxDistance; dist++) {
        const newX = piece.x + dir.dx * dist
        const newY = piece.y + dir.dy * dist

        if (newX < 1 || newX > BOARD_WIDTH || newY < 1 || newY > BOARD_HEIGHT) break

        const blocked = gameState.pieces.some((p) => p.x === newX && p.y === newY)
        if (blocked) break

        // Goalkeeper cannot cross midfield
        if (piece.type === "goalkeeper") {
          if (piece.team === "A" && newX > 8) break
          if (piece.team === "B" && newX < 8) break
        }

        moves.push({ x: newX, y: newY })
      }
    }

    return moves
  }

  function calculateBallKickTargets(fromPos: Position, movesUsed: number): Position[] {
    const targets: Position[] = []
    const remainingMoves = 8 - movesUsed

    // Need at least 1 remaining move to kick
    if (remainingMoves < 1) return targets

    const directions = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
      { dx: 1, dy: 1 },
      { dx: 1, dy: -1 },
      { dx: -1, dy: 1 },
      { dx: -1, dy: -1 },
    ]

    // Ball can move 1 to remainingMoves squares in any direction, like a player
    for (const dir of directions) {
      for (let dist = 1; dist <= remainingMoves; dist++) {
        const newX = fromPos.x + dir.dx * dist
        const newY = fromPos.y + dir.dy * dist

        // Out of bounds
        if (newX < 1 || newX > BOARD_WIDTH || newY < 1 || newY > BOARD_HEIGHT) break

        // Check if blocked by a piece
        const blocked = gameState.pieces.some((p) => p.x === newX && p.y === newY)
        if (blocked) break

        // Add this position as a valid kick target
        targets.push({ x: newX, y: newY })
      }
    }

    return targets
  }

  function handleSquareClick(x: number, y: number) {
    // Check if clicking on a ball kick target
    if (gameState.hasBall && ballKickTargets.some((t) => t.x === x && t.y === y)) {
      kickBall(x, y)
      return
    }

    // Check if clicking on a valid move
    if (gameState.selectedPiece && validMoves.some((m) => m.x === x && m.y === y)) {
      movePiece(x, y)
      return
    }

    // Check if clicking on own piece
    const piece = gameState.pieces.find((p) => p.x === x && p.y === y)
    if (piece && piece.team === gameState.currentTeam && !gameState.movedPieces.includes(piece.id)) {
      selectPiece(piece.id)
    } else {
      deselectPiece()
    }
  }

  function selectPiece(pieceId: string) {
    const piece = gameState.pieces.find((p) => p.id === pieceId)
    if (!piece) return

    setGameState((prev) => ({ ...prev, selectedPiece: pieceId }))
    setValidMoves(calculateValidMoves(piece))
    setBallKickTargets([])
  }

  function deselectPiece() {
    setGameState((prev) => ({ ...prev, selectedPiece: null, hasBall: null }))
    setValidMoves([])
    setBallKickTargets([])
  }

  function movePiece(toX: number, toY: number) {
    const piece = gameState.pieces.find((p) => p.id === gameState.selectedPiece)
    if (!piece) return

    const distance = Math.max(Math.abs(toX - piece.x), Math.abs(toY - piece.y))
    const newPieces = gameState.pieces.map((p) => (p.id === piece.id ? { ...p, x: toX, y: toY } : p))

    const reachedBall = toX === gameState.ball.x && toY === gameState.ball.y
    const newPlayersToMove = gameState.playersToMove - 1

    setGameState((prev) => ({
      ...prev,
      pieces: newPieces,
      movedPieces: [...prev.movedPieces, piece.id],
      playersToMove: newPlayersToMove,
      hasBall: reachedBall ? piece.id : null,
      gameLog: reachedBall
        ? [...prev.gameLog, `${piece.id} reached the ball!`]
        : [...prev.gameLog, `${piece.id} moved to (${toX}, ${toY})`],
    }))

    if (reachedBall) {
      setBallKickTargets(calculateBallKickTargets({ x: toX, y: toY }, distance))
      setValidMoves([])
    } else {
      deselectPiece()
      // Automatically end turn if no more players to move
      if (newPlayersToMove === 0) {
        setTimeout(() => endTurn(), 500)
      }
    }
  }

  function kickBall(toX: number, toY: number) {
    const piece = gameState.pieces.find((p) => p.id === gameState.hasBall)
    if (!piece) return

    // Check for goal - must be in goal area (rows 4, 5, or 6)
    let scored = false
    let scoringTeam: Team | null = null

    if (toX === 1 && (toY === 4 || toY === 5 || toY === 6) && gameState.currentTeam === "B") {
      scored = true
      scoringTeam = "B"
    } else if (toX === BOARD_WIDTH && (toY === 4 || toY === 5 || toY === 6) && gameState.currentTeam === "A") {
      scored = true
      scoringTeam = "A"
    }

    if (scored && scoringTeam) {
      setShowGoalAnimation(true)
      setGoalTeam(scoringTeam)

      setTimeout(() => {
        const newScore = { ...gameState.score, [scoringTeam]: gameState.score[scoringTeam] + 1 }
        const nextTeam: Team = scoringTeam === "A" ? "B" : "A"

        setGameState((prev) => ({
          ...initializeGame(),
          score: newScore,
          currentTeam: nextTeam,
          gameLog: [...prev.gameLog, `GOAL! Team ${scoringTeam} scores!`, `Team ${nextTeam} starts.`],
        }))
        deselectPiece()
        setShowGoalAnimation(false)
        setGoalTeam(null)
      }, 2000)
      return
    }

    setGameState((prev) => ({
      ...prev,
      ball: { x: toX, y: toY },
      gameLog: [...prev.gameLog, `${piece.id} kicked the ball to (${toX}, ${toY})`],
    }))

    deselectPiece()
    
    // Automatically end turn if no more players to move
    if (gameState.playersToMove === 0) {
      setTimeout(() => endTurn(), 500)
    }
  }

  function endTurn() {
    const nextTeam: Team = gameState.currentTeam === "A" ? "B" : "A"
    setGameState((prev) => ({
      ...prev,
      currentTeam: nextTeam,
      movedPieces: [],
      playersToMove: 2,
      selectedPiece: null,
      hasBall: null,
      gameLog: [...prev.gameLog, `Team ${nextTeam}'s turn`],
    }))
    setValidMoves([])
    setBallKickTargets([])
  }

  function resetGame() {
    setGameState(initializeGame())
    setValidMoves([])
    setBallKickTargets([])
    setShowGoalAnimation(false)
    setGoalTeam(null)
  }

  const canEndTurn = gameState.playersToMove === 0 || gameState.movedPieces.length > 0
  const winner = gameState.score.A >= 3 ? "A" : gameState.score.B >= 3 ? "B" : null

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="mb-2 font-mono text-4xl font-bold tracking-tight text-white md:text-5xl">ChessBall</h1>
          <p className="text-sm text-slate-400 md:text-base">Chess meets Football - A Strategic Sports Game</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Game Board */}
          <Card className="border-slate-700 bg-slate-900/50 p-4 backdrop-blur-sm md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-blue-500" />
                  <span className="font-mono text-lg font-bold text-white">{gameState.score.A}</span>
                </div>
                <span className="text-slate-500">-</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-white">{gameState.score.B}</span>
                  <div className="h-6 w-6 rounded-full bg-red-500" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">Players:</span>
                <div className="flex gap-1">
                  {[...Array(2)].map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-3 w-3 rounded-full transition-all",
                        i < gameState.playersToMove ? "bg-emerald-400 shadow-lg shadow-emerald-400/50" : "bg-slate-700",
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Board */}
            <div className="relative mx-auto aspect-[15/9] w-full max-w-4xl overflow-hidden rounded-lg border-4 border-white/20">
              {showGoalAnimation && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                  <div className="animate-bounce text-center">
                    <div
                      className={cn(
                        "mb-4 text-6xl font-bold md:text-8xl",
                        goalTeam === "A" ? "text-blue-400" : "text-red-400",
                      )}
                    >
                      GOAL!
                    </div>
                    <div className="text-2xl text-white md:text-3xl">Team {goalTeam} Scores!</div>
                  </div>
                </div>
              )}

              {winner && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                  <div className="text-center">
                    <div className="mb-4 text-5xl md:text-7xl">🏆</div>
                    <div
                      className={cn(
                        "mb-2 text-5xl font-bold md:text-7xl",
                        winner === "A" ? "text-blue-400" : "text-red-400",
                      )}
                    >
                      Team {winner} Wins!
                    </div>
                    <div className="mb-6 text-xl text-slate-300 md:text-2xl">
                      Final Score: {gameState.score.A} - {gameState.score.B}
                    </div>
                    <Button onClick={resetGame} size="lg" className="bg-emerald-600 hover:bg-emerald-700">
                      Play Again
                    </Button>
                  </div>
                </div>
              )}

              {/* Grid */}
              <div className="grid h-full w-full grid-cols-15 grid-rows-9">
                {Array.from({ length: BOARD_HEIGHT }, (_, row) =>
                  Array.from({ length: BOARD_WIDTH }, (_, col) => {
                    const x = col + 1
                    const y = row + 1
                    const isLight = (row + col) % 2 === 0
                    const isValidMove = validMoves.some((m) => m.x === x && m.y === y)
                    const isKickTarget = ballKickTargets.some((t) => t.x === x && t.y === y)
                    const hasPiece = gameState.pieces.find((p) => p.x === x && p.y === y)
                    const hasBall = gameState.ball.x === x && gameState.ball.y === y
                    const isSelected = hasPiece && hasPiece.id === gameState.selectedPiece
                    const canSelectPiece =
                      hasPiece &&
                      hasPiece.team === gameState.currentTeam &&
                      !gameState.movedPieces.includes(hasPiece.id)
                    
                    const isInteractive = canSelectPiece || isValidMove || isKickTarget

                    return (
                      <button
                        key={`${x}-${y}`}
                        onClick={() => handleSquareClick(x, y)}
                        disabled={winner !== null}
                        className={cn(
                          "relative aspect-square w-full transition-all",
                          isLight ? "bg-emerald-400/40" : "bg-emerald-700/60",
                          isValidMove && "ring-2 ring-inset ring-yellow-400 hover:bg-yellow-400/20",
                          isKickTarget && "ring-2 ring-inset ring-orange-400 hover:bg-orange-400/20",
                          isSelected && "ring-4 ring-inset ring-white",
                          isInteractive && !isSelected ? "hover:brightness-110 cursor-pointer" : "cursor-default",
                        )}
                      >
                        {/* Center circle */}
                        {x === 8 && y === 5 && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-[200%] w-[200%] rounded-full border-2 border-white/30" />
                          </div>
                        )}

                        {/* Midfield line */}
                        {x === 8 && (
                          <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/30" />
                        )}

                        {/* Goal areas */}
                        {(x === 1 || x === BOARD_WIDTH) && (y === 4 || y === 5 || y === 6) && (
                          <div className="absolute inset-0 bg-white/10" />
                        )}

                        {/* Pieces */}
                        {hasPiece && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div
                              className={cn(
                                "h-[70%] w-[70%] rounded-full border-2 border-white shadow-lg transition-all duration-200",
                                hasPiece.team === "A" ? "bg-blue-500" : "bg-red-500",
                                hasPiece.type === "goalkeeper" && "border-4",
                                isSelected && "scale-110 ring-2 ring-white ring-offset-2 ring-offset-transparent",
                                gameState.movedPieces.includes(hasPiece.id) && "opacity-60",
                              )}
                            />
                          </div>
                        )}

                        {/* Ball */}
                        {hasBall && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-[50%] w-[50%] animate-pulse rounded-full border-2 border-slate-900 bg-white shadow-xl" />
                          </div>
                        )}

                        {/* Move indicators */}
                        {isValidMove && !hasPiece && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-yellow-400/70" />
                          </div>
                        )}
                        {isKickTarget && !hasPiece && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-orange-400/70" />
                          </div>
                        )}
                      </button>
                    )
                  }),
                )}
              </div>

              {/* Turn indicator overlay */}
              <div className="absolute left-4 top-4">
                <div
                  className={cn(
                    "animate-fade-in rounded-lg border-2 px-3 py-1.5 font-mono text-sm font-bold backdrop-blur-sm transition-all",
                    gameState.currentTeam === "A"
                      ? "border-blue-400 bg-blue-500/20 text-blue-300"
                      : "border-red-400 bg-red-500/20 text-red-300",
                  )}
                >
                  Team {gameState.currentTeam}'s Turn
                </div>
              </div>

              {gameState.selectedPiece && validMoves.length === 0 && ballKickTargets.length === 0 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                  <div className="rounded-lg border border-yellow-400/50 bg-yellow-500/20 px-4 py-2 text-xs text-yellow-200 backdrop-blur-sm">
                    No valid moves available
                  </div>
                </div>
              )}
              {gameState.hasBall && ballKickTargets.length > 0 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                  <div className="rounded-lg border border-orange-400/50 bg-orange-500/20 px-4 py-2 text-xs text-orange-200 backdrop-blur-sm">
                    Click an orange target to kick the ball
                  </div>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                onClick={endTurn}
                disabled={!canEndTurn || winner !== null}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                End Turn
              </Button>
              <Button
                onClick={resetGame}
                variant="outline"
                className="border-slate-600 bg-transparent text-white hover:bg-slate-800"
              >
                New Game
              </Button>
              {gameState.selectedPiece && (
                <Button
                  onClick={deselectPiece}
                  variant="outline"
                  className="border-slate-600 bg-transparent text-white hover:bg-slate-800"
                >
                  Deselect
                </Button>
              )}
              <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
                {gameState.selectedPiece && <span>Piece selected</span>}
                {gameState.hasBall && <span className="text-orange-400">• Has ball</span>}
              </div>
            </div>
          </Card>

          {/* Game Info Sidebar */}
          <div className="space-y-4">
            <Card className="border-slate-700 bg-slate-900/50 p-4 backdrop-blur-sm">
              <h3 className="mb-3 font-mono text-sm font-bold text-white">Match Progress</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-blue-400">Team A</span>
                  <span className="text-slate-400">{gameState.score.A}/3 goals</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${(gameState.score.A / 3) * 100}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-red-400">Team B</span>
                  <span className="text-slate-400">{gameState.score.B}/3 goals</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-red-500 transition-all duration-500"
                    style={{ width: `${(gameState.score.B / 3) * 100}%` }}
                  />
                </div>
              </div>
            </Card>

            <Card className="border-slate-700 bg-slate-900/50 p-4 backdrop-blur-sm">
              <h3 className="mb-3 font-mono text-sm font-bold text-white">Legend</h3>
              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-blue-500" />
                  <span>Team A (Blue)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-red-500" />
                  <span>Team B (Red)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full border-4 border-white bg-blue-500" />
                  <span>Goalkeeper</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full border-2 border-slate-900 bg-white" />
                  <span>Ball</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-yellow-400/50" />
                  <span>Valid Move</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-orange-400/50" />
                  <span>Kick Target</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-slate-500 opacity-60" />
                  <span>Already Moved</span>
                </div>
              </div>
            </Card>

            <Card className="border-slate-700 bg-slate-900/50 p-4 backdrop-blur-sm">
              <h3 className="mb-3 font-mono text-sm font-bold text-white">Quick Rules</h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li>• 2 moves per turn</li>
                <li>• Pawns move 1-8 squares</li>
                <li>• Goalkeepers move 1-3 squares</li>
                <li>• Reach ball to kick it</li>
                <li>• Score in opponent's goal</li>
                <li>• First to 3 goals wins!</li>
              </ul>
            </Card>

            <Card className="border-slate-700 bg-slate-900/50 p-4 backdrop-blur-sm">
              <h3 className="mb-3 font-mono text-sm font-bold text-white">Game Log</h3>
              <div className="max-h-48 space-y-1 overflow-y-auto text-xs text-slate-400">
                {gameState.gameLog
                  .slice(-10)
                  .reverse()
                  .map((log, i) => (
                    <div
                      key={i}
                      className={cn(
                        "border-l-2 pl-2 transition-all",
                        log.includes("GOAL") ? "border-yellow-400 text-yellow-400 font-bold" : "border-slate-700",
                      )}
                    >
                      {log}
                    </div>
                  ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
