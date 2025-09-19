import { type NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import { withAuth } from "@/lib/middleware"
import type { Invitation, User, AuthToken } from "@/lib/models"
import { generateToken } from "@/lib/auth"

// POST /api/invitations/[id]/accept - Accept an invitation addressed to the authenticated user's email
export const POST = withAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()
    const id = request.nextUrl.pathname.split("/").slice(-2)[0]

    if (!id) {
      return NextResponse.json({ error: "Invitation id is required" }, { status: 400 })
    }

    const invitation = await db
      .collection<Invitation>("invitations")
      .findOne({ _id: new ObjectId(id) })

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }

    if (invitation.email !== user.email) {
      return NextResponse.json({ error: "This invitation does not belong to your account" }, { status: 403 })
    }

    if (invitation.status !== "pending") {
      return NextResponse.json({ error: "Invitation is not pending" }, { status: 400 })
    }

    // Ensure membership is in the invited tenant and normalize role/subscription for invited member
    await db
      .collection<User>("users")
      .updateOne(
        { email: user.email },
        {
          $set: {
            tenantId: invitation.tenantId,
            role: "Member",
            subscription: "Free",
            updatedAt: new Date(),
          },
        },
      )

    // Mark invitation accepted
    await db
      .collection<Invitation>("invitations")
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: { status: "accepted", respondedAt: new Date(), updatedAt: new Date() } },
      )

    // Load updated user and issue a fresh token reflecting new tenant
    const updatedUser = await db.collection<User>("users").findOne({ email: user.email, tenantId: invitation.tenantId })
    if (!updatedUser) {
      return NextResponse.json({ error: "User not found after accepting invitation" }, { status: 500 })
    }

    const token = generateToken({
      userId: (updatedUser as any)._id?.toString() || "",
      email: updatedUser.email,
      role: updatedUser.role,
      tenantId: updatedUser.tenantId,
      subscription: updatedUser.subscription,
    })

    return NextResponse.json({
      message: "Invitation accepted",
      tenantId: invitation.tenantId,
      token,
      user: {
        id: (updatedUser as any)._id?.toString() || "",
        email: updatedUser.email,
        role: updatedUser.role,
        tenantId: updatedUser.tenantId,
        subscription: updatedUser.subscription,
      },
    })
  } catch (error) {
    console.error("Error accepting invitation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})


