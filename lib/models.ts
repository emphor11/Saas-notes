export interface User {
  _id?: string
  email: string
  password: string
  role: "Admin" | "Member"
  tenantId: string
  subscription: "Free" | "Pro"
  createdAt: Date
  updatedAt: Date
}

export interface Note {
  _id?: string
  title: string
  content: string
  userId: string
  tenantId: string
  createdAt: Date
  updatedAt: Date
}

export interface Tenant {
  _id?: string
  name: string
  createdAt: Date
  updatedAt: Date
}

export interface AuthToken {
  userId: string
  email: string
  role: "Admin" | "Member"
  tenantId: string
  subscription: "Free" | "Pro"
}

export interface Invitation {
  _id?: string
  tenantId: string
  email: string
  status: "pending" | "accepted" | "declined"
  token: string
  createdByUserId: string
  createdAt: Date
  updatedAt: Date
  respondedAt?: Date
}
