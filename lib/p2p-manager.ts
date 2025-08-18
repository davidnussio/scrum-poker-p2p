export type MessageType =
  | "user-joined"
  | "user-left"
  | "vote-cast"
  | "estimates-cleared"
  | "timer-update"
  | "visibility-toggle"
  | "user-removed"

export interface P2PMessage {
  type: MessageType
  data: any
  senderId: string
  timestamp: number
}

export interface Participant {
  id: string
  name: string
  isOwner?: boolean
  vote?: number | null
}

export class P2PManager {
  private connections: Map<string, RTCPeerConnection> = new Map()
  private dataChannels: Map<string, RTCDataChannel> = new Map()
  private messageHandlers: Map<MessageType, (data: any, senderId: string) => void> = new Map()
  private isHost = false
  private userId: string
  private userName: string

  constructor(userId: string, userName: string, isHost = false) {
    this.userId = userId
    this.userName = userName
    this.isHost = isHost
  }

  // Register message handlers
  onMessage(type: MessageType, handler: (data: any, senderId: string) => void) {
    this.messageHandlers.set(type, handler)
  }

  // Create peer connection
  private createPeerConnection(peerId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }],
    })

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        // In a real app, you'd send this through a signaling server
        // For demo purposes, we'll use localStorage as a simple signaling mechanism
        this.sendSignalingMessage(peerId, {
          type: "ice-candidate",
          candidate: event.candidate,
        })
      }
    }

    pc.ondatachannel = (event) => {
      const channel = event.channel
      this.setupDataChannel(channel, peerId)
    }

    this.connections.set(peerId, pc)
    return pc
  }

  // Setup data channel
  private setupDataChannel(channel: RTCDataChannel, peerId: string) {
    channel.onopen = () => {
      console.log(`Data channel opened with ${peerId}`)
      this.dataChannels.set(peerId, channel)

      // Send user joined message
      this.broadcast({
        type: "user-joined",
        data: { id: this.userId, name: this.userName, isOwner: this.isHost },
        senderId: this.userId,
        timestamp: Date.now(),
      })
    }

    channel.onmessage = (event) => {
      try {
        const message: P2PMessage = JSON.parse(event.data)
        const handler = this.messageHandlers.get(message.type)
        if (handler) {
          handler(message.data, message.senderId)
        }
      } catch (error) {
        console.error("Error parsing message:", error)
      }
    }

    channel.onclose = () => {
      console.log(`Data channel closed with ${peerId}`)
      this.dataChannels.delete(peerId)
      this.connections.delete(peerId)
    }
  }

  // Simple signaling using localStorage (for demo purposes)
  private sendSignalingMessage(peerId: string, message: any) {
    const key = `signal_${peerId}_${this.userId}`
    localStorage.setItem(key, JSON.stringify(message))

    // Clean up after a short delay
    setTimeout(() => {
      localStorage.removeItem(key)
    }, 5000)
  }

  private listenForSignalingMessages(peerId: string) {
    const key = `signal_${this.userId}_${peerId}`

    const checkForMessages = () => {
      const message = localStorage.getItem(key)
      if (message) {
        try {
          const parsed = JSON.parse(message)
          this.handleSignalingMessage(peerId, parsed)
          localStorage.removeItem(key)
        } catch (error) {
          console.error("Error parsing signaling message:", error)
        }
      }
    }

    // Poll for messages (in a real app, you'd use a proper signaling server)
    const interval = setInterval(checkForMessages, 1000)

    // Clean up after 30 seconds
    setTimeout(() => {
      clearInterval(interval)
    }, 30000)
  }

  private async handleSignalingMessage(peerId: string, message: any) {
    const pc = this.connections.get(peerId)
    if (!pc) return

    switch (message.type) {
      case "offer":
        await pc.setRemoteDescription(message.offer)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        this.sendSignalingMessage(peerId, {
          type: "answer",
          answer: answer,
        })
        break

      case "answer":
        await pc.setRemoteDescription(message.answer)
        break

      case "ice-candidate":
        await pc.addIceCandidate(message.candidate)
        break
    }
  }

  // Connect to a peer (for joining a room)
  async connectToPeer(peerId: string): Promise<void> {
    const pc = this.createPeerConnection(peerId)

    // Create data channel
    const channel = pc.createDataChannel("scrum-poker", {
      ordered: true,
    })
    this.setupDataChannel(channel, peerId)

    // Create offer
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)

    this.sendSignalingMessage(peerId, {
      type: "offer",
      offer: offer,
    })

    this.listenForSignalingMessages(peerId)
  }

  // Accept connection from a peer (for hosting a room)
  async acceptConnection(peerId: string): Promise<void> {
    this.createPeerConnection(peerId)
    this.listenForSignalingMessages(peerId)
  }

  // Broadcast message to all connected peers
  broadcast(message: P2PMessage) {
    const messageStr = JSON.stringify(message)
    this.dataChannels.forEach((channel, peerId) => {
      if (channel.readyState === "open") {
        channel.send(messageStr)
      }
    })
  }

  // Send message to specific peer
  sendToPeer(peerId: string, message: P2PMessage) {
    const channel = this.dataChannels.get(peerId)
    if (channel && channel.readyState === "open") {
      channel.send(JSON.stringify(message))
    }
  }

  // Get connected peers
  getConnectedPeers(): string[] {
    return Array.from(this.dataChannels.keys()).filter((peerId) => this.dataChannels.get(peerId)?.readyState === "open")
  }

  // Disconnect from all peers
  disconnect() {
    this.dataChannels.forEach((channel) => channel.close())
    this.connections.forEach((pc) => pc.close())
    this.dataChannels.clear()
    this.connections.clear()
  }
}
