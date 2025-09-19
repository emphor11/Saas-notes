import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { withAuth } from "@/lib/middleware"
import type { Note, AuthToken } from "@/lib/models"
import { ObjectId } from "mongodb"

// GET /api/notes/[id] - Get a specific note
export const GET = withAuth(async (request: NextRequest, user: AuthToken, { params }: { params: { id: string } }) => {
  try {
    const { id } = params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid note ID" }, { status: 400 })
    }

    const db = await getDatabase()
    const note = await db.collection<Note>("notes").findOne({
      _id: new ObjectId(id),
      tenantId: user.tenantId, // Ensure tenant isolation
    })

    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    return NextResponse.json({ note })
  } catch (error) {
    console.error("Error fetching note:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// PUT /api/notes/[id] - Update a specific note
export const PUT = withAuth(async (request: NextRequest, user: AuthToken, { params }: { params: { id: string } }) => {
  try {
    const { id } = params
    const { title, content } = await request.json()

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid note ID" }, { status: 400 })
    }

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
    }

    const db = await getDatabase()

    // Check if note exists and belongs to user's tenant
    const existingNote = await db.collection<Note>("notes").findOne({
      _id: new ObjectId(id),
      tenantId: user.tenantId,
    })

    if (!existingNote) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    // Members can only edit their own notes, Admins can edit any note in their tenant
    if (user.role === "Member" && existingNote.userId !== user.userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const result = await db.collection<Note>("notes").updateOne(
      { _id: new ObjectId(id), tenantId: user.tenantId },
      {
        $set: {
          title,
          content,
          updatedAt: new Date(),
        },
      },
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    const updatedNote = await db.collection<Note>("notes").findOne({
      _id: new ObjectId(id),
    })

    return NextResponse.json({ note: updatedNote })
  } catch (error) {
    console.error("Error updating note:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// DELETE /api/notes/[id] - Delete a specific note
export const DELETE = withAuth(
  async (request: NextRequest, user: AuthToken, { params }: { params: { id: string } }) => {
    try {
      const { id } = params

      if (!ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid note ID" }, { status: 400 })
      }

      const db = await getDatabase()

      // Check if note exists and belongs to user's tenant
      const existingNote = await db.collection<Note>("notes").findOne({
        _id: new ObjectId(id),
        tenantId: user.tenantId,
      })

      if (!existingNote) {
        return NextResponse.json({ error: "Note not found" }, { status: 404 })
      }

      // Members can only delete their own notes, Admins can delete any note in their tenant
      if (user.role === "Member" && existingNote.userId !== user.userId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
      }

      const result = await db.collection<Note>("notes").deleteOne({
        _id: new ObjectId(id),
        tenantId: user.tenantId,
      })

      if (result.deletedCount === 0) {
        return NextResponse.json({ error: "Note not found" }, { status: 404 })
      }

      return NextResponse.json({ message: "Note deleted successfully" })
    } catch (error) {
      console.error("Error deleting note:", error)
      return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
  },
)
