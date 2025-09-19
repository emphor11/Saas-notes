import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAdminAuth, withAuth } from "@/lib/middleware"
import type { Invitation, User, AuthToken } from "@/lib/models"
import { randomBytes } from "crypto"

// GET /api/invitations - List invitations for the authenticated user's email
export const GET = withAuth(async (_request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()
    const invitations = await db
      .collection<Invitation>("invitations")
      .find({ email: user.email })
      .sort({ createdAt: -1 })
      .toArray()

    const serialized = invitations.map((inv) => ({
      _id: (inv as any)._id?.toString() || "",
      email: inv.email,
      tenantId: inv.tenantId,
      status: inv.status,
      createdAt: inv.createdAt instanceof Date ? inv.createdAt.toISOString() : (inv.createdAt as any),
    }))

    return NextResponse.json({ invitations: serialized })
  } catch (error) {
    console.error("Error fetching invitations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/invitations - Create a new invitation (Admin only)
export const POST = withAdminAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const normalizedEmail = String(email).trim().toLowerCase()

    // Prevent inviting an existing member of the same tenant
    const existingUser = await db
      .collection<User>("users")
      .findOne({ email: normalizedEmail, tenantId: user.tenantId })
    if (existingUser) {
      return NextResponse.json({ error: "User already exists in this tenant" }, { status: 409 })
    }

    // Prevent duplicate pending invite
    const existingInvite = await db.collection<Invitation>("invitations").findOne({
      email: normalizedEmail,
      tenantId: user.tenantId,
      status: "pending",
    })
    if (existingInvite) {
      return NextResponse.json({ error: "A pending invitation already exists for this user" }, { status: 409 })
    }

    const token = randomBytes(16).toString("hex")
    const invite: Omit<Invitation, "_id"> = {
      email: normalizedEmail,
      tenantId: user.tenantId,
      status: "pending",
      token,
      createdByUserId: user.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await db.collection<Invitation>("invitations").insertOne(invite)

    return NextResponse.json({
      message: "Invitation created successfully",
      invitation: { ...invite, _id: result.insertedId.toString() },
    })
  } catch (error) {
    console.error("Error creating invitation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})


