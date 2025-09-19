import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAdminAuth } from "@/lib/middleware"
import type { User, AuthToken } from "@/lib/models"
import { hashPassword } from "@/lib/auth"

// GET /api/users - List all users in the tenant (Admin only)
export const GET = withAdminAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()

    // Only return users from the admin's tenant
    const users = await db
      .collection<User>("users")
      .find(
        { tenantId: user.tenantId },
        {
          projection: {
            password: 0, // Exclude password from response
          },
        },
      )
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/users - Invite a new user to the tenant (Admin only)
export const POST = withAdminAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    // Check for existing user in the same tenant
    const existingUser = await db.collection<User>("users").findOne({ email, tenantId: user.tenantId })
    if (existingUser) {
      return NextResponse.json({ error: "User already exists in this tenant" }, { status: 409 })
    }

    // Generate a temporary password
    const tempPassword = Math.random().toString(36).slice(-10)
    const passwordHash = await hashPassword(tempPassword)

    const newUser: Omit<User, "_id"> = {
      email,
      password: passwordHash,
      role: "Member",
      tenantId: user.tenantId,
      subscription: "Free",
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await db.collection<User>("users").insertOne(newUser)

    return NextResponse.json({
      message: "Invitation created successfully",
      user: {
        email,
        role: "Member" as const,
        tenantId: user.tenantId,
        subscription: "Free" as const,
      },
      temporaryPassword: tempPassword,
    })
  } catch (error) {
    console.error("Error inviting user:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
