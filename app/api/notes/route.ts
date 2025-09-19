import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth } from "@/lib/middleware"
import type { Note, AuthToken } from "@/lib/models"

// GET /api/notes - List all notes for the authenticated user's tenant
export const GET = withAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const db = await getDatabase()

    // All users see all notes within their tenant
    const query = { tenantId: user.tenantId }

    const notes = await db.collection<Note>("notes").find(query).sort({ createdAt: -1 }).toArray()

    return NextResponse.json({ notes })
  } catch (error) {
    console.error("Error fetching notes:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/notes - Create a new note
export const POST = withAuth(async (request: NextRequest, user: AuthToken) => {
  try {
    const { title, content } = await request.json()

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
    }

    const db = await getDatabase()

    // Check subscription limits for Free users
    if (user.subscription === "Free") {
      const noteCount = await db
        .collection<Note>("notes")
        .countDocuments({ userId: user.userId, tenantId: user.tenantId })

      if (noteCount >= 3) {
        return NextResponse.json(
          { error: "Free plan limited to 3 notes. Upgrade to Pro for unlimited notes." },
          { status: 403 },
        )
      }
    }

    const newNote: Omit<Note, "_id"> = {
      title,
      content,
      userId: user.userId,
      tenantId: user.tenantId,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await db.collection<Note>("notes").insertOne(newNote)

    return NextResponse.json(
      {
        note: {
          id: result.insertedId.toString(),
          ...newNote,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Error creating note:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
