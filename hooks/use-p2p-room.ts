"use client"

import { useState, useEffect, useCallback } from "react"
import { P2PManager, type Participant } from "@/lib/p2p-manager"

export interface RoomState {
  participants: Participant[]
  votes: Map<string, number | null>
  isHidden: boolean
  elapsedTime: number
  isTimerRunning: boolean
  costPerHour: number
}

export function useP2PRoom(roomId: string, userId: string, userName: string, isOwner: boolean) {
  const [p2pManager, setP2pManager] = useState<P2PManager | null>(null)
  const [roomState, setRoomState] = useState<RoomState>({
    participants: [],
    votes: new Map(),
    isHidden: false,
    elapsedTime: 0,
    isTimerRunning: true,
    costPerHour: 50,
  })

  // Initialize P2P manager
  useEffect(() => {
    const manager = new P2PManager(userId, userName, isOwner)
    setP2pManager(manager)

    // Add current user to participants
    setRoomState((prev) => ({
      ...prev,
      participants: [{ id: userId, name: userName, isOwner }],
    }))

    // Set up message handlers
    manager.onMessage("user-joined", (data: Participant) => {
      setRoomState((prev) => ({
        ...prev,
        participants: [...prev.participants.filter((p) => p.id !== data.id), data],
      }))
    })

    manager.onMessage("user-left", (data: { userId: string }) => {
      setRoomState((prev) => ({
        ...prev,
        participants: prev.participants.filter((p) => p.id !== data.userId),
      }))
    })

    manager.onMessage("vote-cast", (data: { userId: string; vote: number | null }) => {
      setRoomState((prev) => {
        const newVotes = new Map(prev.votes)
        newVotes.set(data.userId, data.vote)
        return { ...prev, votes: newVotes }
      })
    })

    manager.onMessage("estimates-cleared", () => {
      setRoomState((prev) => ({
        ...prev,
        votes: new Map(),
      }))
    })

    manager.onMessage("timer-update", (data: { elapsedTime: number; isRunning: boolean }) => {
      setRoomState((prev) => ({
        ...prev,
        elapsedTime: data.elapsedTime,
        isTimerRunning: data.isRunning,
      }))
    })

    manager.onMessage("visibility-toggle", (data: { isHidden: boolean }) => {
      setRoomState((prev) => ({
        ...prev,
        isHidden: data.isHidden,
      }))
    })

    manager.onMessage("user-removed", (data: { userId: string }) => {
      setRoomState((prev) => ({
        ...prev,
        participants: prev.participants.filter((p) => p.id !== data.userId),
      }))
    })

    return () => {
      manager.disconnect()
    }
  }, [roomId, userId, userName, isOwner])

  // Connect to room
  const connectToRoom = useCallback(async () => {
    if (!p2pManager) return

    if (isOwner) {
      // Host: wait for connections
      const hostId = localStorage.getItem(`room_${roomId}_host`)
      if (hostId) {
        await p2pManager.acceptConnection(hostId)
      }
    } else {
      // Join: connect to host
      const hostId = localStorage.getItem(`room_${roomId}_host`)
      if (hostId) {
        await p2pManager.connectToPeer(hostId)
      }
    }
  }, [p2pManager, roomId, isOwner])

  // Cast vote
  const castVote = useCallback(
    (vote: number | null) => {
      if (!p2pManager) return

      setRoomState((prev) => {
        const newVotes = new Map(prev.votes)
        newVotes.set(userId, vote)
        return { ...prev, votes: newVotes }
      })

      p2pManager.broadcast({
        type: "vote-cast",
        data: { userId, vote },
        senderId: userId,
        timestamp: Date.now(),
      })
    },
    [p2pManager, userId],
  )

  // Clear estimates
  const clearEstimates = useCallback(() => {
    if (!p2pManager) return

    setRoomState((prev) => ({
      ...prev,
      votes: new Map(),
    }))

    p2pManager.broadcast({
      type: "estimates-cleared",
      data: {},
      senderId: userId,
      timestamp: Date.now(),
    })
  }, [p2pManager, userId])

  // Toggle visibility
  const toggleVisibility = useCallback(() => {
    if (!p2pManager) return

    setRoomState((prev) => {
      const newHidden = !prev.isHidden

      p2pManager.broadcast({
        type: "visibility-toggle",
        data: { isHidden: newHidden },
        senderId: userId,
        timestamp: Date.now(),
      })

      return { ...prev, isHidden: newHidden }
    })
  }, [p2pManager, userId])

  // Update timer
  const updateTimer = useCallback(
    (elapsedTime: number, isRunning: boolean) => {
      if (!p2pManager) return

      setRoomState((prev) => ({
        ...prev,
        elapsedTime,
        isTimerRunning: isRunning,
      }))

      p2pManager.broadcast({
        type: "timer-update",
        data: { elapsedTime, isRunning },
        senderId: userId,
        timestamp: Date.now(),
      })
    },
    [p2pManager, userId],
  )

  // Remove participant (owner only)
  const removeParticipant = useCallback(
    (participantId: string) => {
      if (!p2pManager || !isOwner) return

      setRoomState((prev) => ({
        ...prev,
        participants: prev.participants.filter((p) => p.id !== participantId),
      }))

      p2pManager.broadcast({
        type: "user-removed",
        data: { userId: participantId },
        senderId: userId,
        timestamp: Date.now(),
      })
    },
    [p2pManager, userId, isOwner],
  )

  return {
    roomState,
    connectToRoom,
    castVote,
    clearEstimates,
    toggleVisibility,
    updateTimer,
    removeParticipant,
    setRoomState,
  }
}
