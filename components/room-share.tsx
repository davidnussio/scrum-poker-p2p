"use client"

import { useState } from "react"
import QRCode from "qrcode"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Copy, QrCode, Share2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

interface RoomShareProps {
  roomId: string
}

export function RoomShare({ roomId }: RoomShareProps) {
  const { toast } = useToast()
  const [qrCode, setQrCode] = useState<string>("")

  const generateQrCode = async () => {
    try {
      const url = `${window.location.origin}/room/${roomId}`
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 300,
        margin: 2,
        color: {
          dark: "#334155", // slate-700
          light: "#ffffff",
        },
      })
      console.log(qrDataUrl)
      setQrCode(qrDataUrl)
    } catch (err) {
      console.error("Failed to generate QR code:", err)
    }
  }

  const handleCopyRoomId = () => {
    navigator.clipboard.writeText(roomId)
    toast({
      title: "Room ID copied!",
      description: "Share this ID with your team members",
    })
  }

  const handleCopyLink = () => {
    const url = `${window.location.origin}/room/${roomId}`
    navigator.clipboard.writeText(url)
    toast({
      title: "Link copied!",
      description: "Share this link with your team members",
    })
  }

  return (
    <Dialog
      onOpenChange={(open) => {
      console.log("dsfjosadjfsad")
        if (open) {
          generateQrCode()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2 className="w-4 h-4 mr-2" />
          Share Room
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share room</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center space-y-4">
            {qrCode && (
              <div className="border rounded-lg p-4 bg-white">
                <img src={qrCode || "/placeholder.svg"} alt="Room QR Code" className="w-64 h-64" />
              </div>
            )}
            <p className="text-sm text-center text-muted-foreground">Scan this QR code to join the room</p>
          </div>
          <DialogFooter>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" className="w-full" onClick={handleCopyRoomId}>
                <Copy className="w-4 h-4 mr-2" />
                Copy Room ID: {roomId}
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" className="w-full" onClick={handleCopyLink}>
                <QrCode className="w-4 h-4 mr-2" />
                Copy Room Link
              </Button>
            </div>
          </div>
           </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
