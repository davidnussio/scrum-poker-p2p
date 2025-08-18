"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Plus } from "lucide-react"

export default function EntryPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [roomId, setRoomId] = useState("")
  const [roomName, setRoomName] = useState("")
  const [error, setError] = useState("")

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !roomId) {
      setError("Please fill in all fields")
      return
    }

    // Store user info in localStorage
    localStorage.setItem("userName", name)
    localStorage.setItem("userId", Math.random().toString(36).substr(2, 9))

    router.push(`/room/${roomId}`)
  }

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !roomName) {
      setError("Please fill in all fields")
      return
    }

    // Generate room ID and store user info
    const newRoomId = Math.random().toString(36).substr(2, 9)
    localStorage.setItem("userName", name)
    const userId = Math.random().toString(36).substr(2, 9)
    localStorage.setItem("userId", userId)
    localStorage.setItem(`room_${newRoomId}_owner`, userId)

    router.push(`/room/${newRoomId}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Scrum Poker</CardTitle>
          <CardDescription>Join a planning session or create a new one</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="join">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="join">Join Room</TabsTrigger>
              <TabsTrigger value="create">Create Room</TabsTrigger>
            </TabsList>

            <TabsContent value="join">
              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Your Name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="roomId">Room ID</Label>
                  <Input
                    id="roomId"
                    placeholder="Enter room ID"
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                  />
                </div>

                {error && <p className="text-sm text-red-500">{error}</p>}

                <Button type="submit" className="w-full">
                  <Users className="w-4 h-4 mr-2" />
                  Join Room
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="create">
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="createName">Your Name</Label>
                  <Input
                    id="createName"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="roomName">Room Name</Label>
                  <Input
                    id="roomName"
                    placeholder="Enter room name"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                  />
                </div>

                {error && <p className="text-sm text-red-500">{error}</p>}

                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Room
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
