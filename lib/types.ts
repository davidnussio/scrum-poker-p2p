export type User = {
  id: string
  name: string
  isOwner?: boolean
}

export type Room = {
  id: string
  name: string
  ownerId: string
  participants: User[]
}

export type Estimate = {
  userId: string
  points: number | null
}
