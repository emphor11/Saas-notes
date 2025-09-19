import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAdminAuth } from "@/lib/middleware"
import { generateToken } from "@/lib/auth"
import type { User, AuthToken } from "@/lib/models"
import { ObjectId } from "mongodb"

// POST /api/subscription/upgrade - Upgrade user to Pro subscription
export const POST = withAdminAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()

    // Check if user is already on Pro
    if (user.subscription === "Pro") {
      return NextResponse.json({ error: "User is already on Pro subscription" }, { status: 400 })
    }

    // Update user subscription to Pro
    const result = await db.collection<User>("users").updateOne(
      { _id: new ObjectId(user.userId), tenantId: user.tenantId },
      {
        $set: {
          subscription: "Pro",
          updatedAt: new Date(),
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Fetch updated user to issue a fresh token
    const updatedUser = await db.collection<User>("users").findOne({ _id: new ObjectId(user.userId) })
    if (!updatedUser) {
      return NextResponse.json({ error: "User not found after update" }, { status: 404 })
    }

    const newToken = generateToken({
      userId: updatedUser._id!.toString(),
      email: updatedUser.email,
      role: updatedUser.role,
      tenantId: updatedUser.tenantId,
      subscription: updatedUser.subscription,
    })

    return NextResponse.json({
      message: "Successfully upgraded to Pro subscription",
      subscription: "Pro",
      token: newToken,
      user: {
        id: updatedUser._id!.toString(),
        email: updatedUser.email,
        role: updatedUser.role,
        tenantId: updatedUser.tenantId,
        subscription: updatedUser.subscription,
      },
    })
  } catch (error) {
    console.error("Error upgrading subscription:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
