"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Coffee, Timer, DollarSign, UserMinus, LogOut } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { RoomShare } from "@/components/room-share"
import { useP2PRoom } from "@/hooks/use-p2p-room"

const CARD_VALUES = [
  { display: "?", value: null },
  { display: <Coffee className="w-5 h-5" />, value: 0.5 },
  { display: "0", value: 0 },
  { display: "0.5", value: 0.5 },
  { display: "1", value: 1 },
  { display: "2", value: 2 },
  { display: "3", value: 3 },
  { display: "5", value: 5 },
  { display: "8", value: 8 },
  { display: "13", value: 13 },
  { display: "20", value: 20 },
  { display: "40", value: 40 },
  { display: "100", value: 100 },
]

export default function ScrumPokerRoom({ params }: { params: { roomId: string } }) {
  const router = useRouter()
  const { toast } = useToast()
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string; isOwner: boolean } | null>(null)
  const [selectedValue, setSelectedValue] = useState<number | null>(null)

  // Initialize user
  useEffect(() => {
    const userName = localStorage.getItem("userName")
    const userId = localStorage.getItem("userId")
    const isOwner = localStorage.getItem(`room_${params.roomId}_owner`) === userId

    if (!userName || !userId) {
      router.push("/")
      return
    }

    setCurrentUser({ id: userId, name: userName, isOwner })

    // Store host ID for P2P connections
    if (isOwner) {
      localStorage.setItem(`room_${params.roomId}_host`, userId)
    }
  }, [params.roomId, router])

  const {
    roomState,
    connectToRoom,
    castVote,
    clearEstimates,
    toggleVisibility,
    updateTimer,
    removeParticipant,
    setRoomState,
  } = useP2PRoom(params.roomId, currentUser?.id || "", currentUser?.name || "", currentUser?.isOwner || false)

  // Connect to room when user is ready
  useEffect(() => {
    if (currentUser) {
      connectToRoom()
    }
  }, [currentUser, connectToRoom])

  // Timer effect
  useEffect(() => {
    let intervalId: NodeJS.Timeout

    if (roomState.isTimerRunning && currentUser?.isOwner) {
      intervalId = setInterval(() => {
        const newTime = roomState.elapsedTime + 1
        updateTimer(newTime, true)
      }, 1000)
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [roomState.isTimerRunning, roomState.elapsedTime, currentUser?.isOwner, updateTimer])

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  const calculateCost = (): number => {
    const hourlyTeamCost = roomState.participants.length * roomState.costPerHour
    const costPerSecond = hourlyTeamCost / 3600
    return Number((costPerSecond * roomState.elapsedTime).toFixed(2))
  }

  const handleCardClick = (value: number | null) => {
    setSelectedValue(value)
    castVote(value)
  }

  const handleToggleTimer = () => {
    if (currentUser?.isOwner) {
      updateTimer(roomState.elapsedTime, !roomState.isTimerRunning)
    }
  }

  const handleResetTimer = () => {
    if (currentUser?.isOwner) {
      updateTimer(0, roomState.isTimerRunning)
    }
  }

  const handleLeaveRoom = () => {
    localStorage.removeItem("userName")
    localStorage.removeItem("userId")
    localStorage.removeItem(`room_${params.roomId}_owner`)
    localStorage.removeItem(`room_${params.roomId}_host`)
    router.push("/")
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4">Connecting to room...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Room: {params.roomId}</h1>
        <div className="space-x-2">
          <RoomShare roomId={params.roomId} />
          <Button variant="outline" size="sm" onClick={handleLeaveRoom}>
            <LogOut className="w-4 h-4 mr-2" />
            Leave Room
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap gap-6 items-center justify-between">
          <div className="flex items-center gap-4">
            <Timer className="w-5 h-5 text-slate-600" />
            <div className="text-2xl font-mono">{formatTime(roomState.elapsedTime)}</div>
            {currentUser.isOwner && (
              <div className="space-x-2">
                <Button variant="outline" size="sm" onClick={handleToggleTimer}>
                  {roomState.isTimerRunning ? "Pause" : "Start"}
                </Button>
                <Button variant="outline" size="sm" onClick={handleResetTimer}>
                  Reset
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <DollarSign className="w-5 h-5 text-slate-600" />
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={roomState.costPerHour}
                onChange={(e) => setRoomState((prev) => ({ ...prev, costPerHour: Number(e.target.value) }))}
                className="w-20"
                disabled={!currentUser.isOwner}
              />
              <span className="text-sm text-slate-500">/hour per person</span>
            </div>
            <div className="text-2xl font-mono">${calculateCost()}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
        {CARD_VALUES.map((card, index) => (
          <Card
            key={index}
            className={`relative aspect-[3/4] flex items-center justify-center cursor-pointer transition-all hover:scale-105 ${
              selectedValue === card.value ? "bg-slate-600 text-white" : "bg-white"
            }`}
            onClick={() => handleCardClick(card.value)}
          >
            <div className="absolute top-2 left-2 text-xs opacity-50">◈</div>
            <div className="absolute top-2 right-2 text-xs opacity-50">◈</div>
            <div className="absolute bottom-2 left-2 text-xs opacity-50">◈</div>
            <div className="absolute bottom-2 right-2 text-xs opacity-50">◈</div>
            <div className="text-2xl font-medium">{card.display}</div>
          </Card>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl text-slate-600">Results ({roomState.participants.length} participants)</h2>
          <div className="space-x-4">
            <Button variant="secondary" onClick={clearEstimates}>
              Delete Estimates
            </Button>
            <Button variant="outline" onClick={toggleVisibility}>
              {roomState.isHidden ? "Show" : "Hide"}
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Story Points</TableHead>
              {currentUser.isOwner && <TableHead className="w-[100px]">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {roomState.participants.map((participant) => (
              <TableRow key={participant.id}>
                <TableCell>
                  {participant.name}
                  {participant.isOwner && (
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Owner</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {roomState.isHidden ? "?" : (roomState.votes.get(participant.id) ?? "—")}
                </TableCell>
                {currentUser.isOwner && (
                  <TableCell>
                    {!participant.isOwner && (
                      <Button variant="ghost" size="sm" onClick={() => removeParticipant(participant.id)}>
                        <UserMinus className="w-4 h-4" />
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
