import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "./auth"
import type { AuthToken } from "./models"

export function withAuth(handler: (request: NextRequest, user: AuthToken) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const authHeader = request.headers.get("authorization")

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Authorization token required" }, { status: 401 })
    }

    const token = authHeader.substring(7)
    const user = verifyToken(token)

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    return handler(request, user)
  }
}

export function withAdminAuth(handler: (request: NextRequest, user: AuthToken) => Promise<NextResponse>) {
  return withAuth(async (request: NextRequest, user: AuthToken) => {
    if (user.role !== "Admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    return handler(request, user)
  })
}
