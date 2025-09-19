import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth } from "@/lib/middleware"
import type { Note, AuthToken } from "@/lib/models"

// GET /api/subscription/status - Get subscription status and usage
export const GET = withAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()

    // Count notes across the tenant for display
    const tenantNoteCount = await db
      .collection<Note>("notes")
      .countDocuments({ tenantId: user.tenantId })

    // Count notes for this user to enforce Free plan limit per-user
    const userNoteCount = await db
      .collection<Note>("notes")
      .countDocuments({ userId: user.userId, tenantId: user.tenantId })

    const subscriptionInfo = {
      subscription: user.subscription,
      noteCount: tenantNoteCount,
      noteLimit: user.subscription === "Free" ? 3 : null,
      canCreateMore: user.subscription === "Pro" || userNoteCount < 3,
    }

    return NextResponse.json(subscriptionInfo)
  } catch (error) {
    console.error("Error fetching subscription status:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
