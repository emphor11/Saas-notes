import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { hashPassword, generateToken } from "@/lib/auth"
import type { User } from "@/lib/models"

export async function POST(request: NextRequest) {
  try {
    const { email, password, tenantId, role = "Member" } = await request.json()

    if (!email || !password || !tenantId) {
      return NextResponse.json({ error: "Email, password, and tenantId are required" }, { status: 400 })
    }

    // Validate tenant exists
    const validTenants = ["acme", "globex"]
    if (!validTenants.includes(tenantId)) {
      return NextResponse.json({ error: "Invalid tenant" }, { status: 400 })
    }

    const db = await getDatabase()

    // Check if user already exists
    const existingUser = await db.collection<User>("users").findOne({
      email,
      tenantId,
    })

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }

    const hashedPassword = await hashPassword(password)
    const newUser: Omit<User, "_id"> = {
      email,
      password: hashedPassword,
      role: role as "Admin" | "Member",
      tenantId,
      subscription: "Free",
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await db.collection<User>("users").insertOne(newUser)
    const userId = result.insertedId.toString()

    const token = generateToken({
      userId,
      email,
      role: role as "Admin" | "Member",
      tenantId,
      subscription: "Free",
    })

    return NextResponse.json({
      token,
      user: {
        id: userId,
        email,
        role,
        tenantId,
        subscription: "Free",
      },
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
