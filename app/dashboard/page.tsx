"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Plus, Edit, Trash2, Crown, LogOut, UserPlus, Mail, Check } from "lucide-react"

interface User {
  id: string
  email: string
  role: "Admin" | "Member"
  tenantId: string
  subscription: "Free" | "Pro"
}

interface Note {
  _id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

interface SubscriptionStatus {
  subscription: "Free" | "Pro"
  noteCount: number
  noteLimit: number | null
  canCreateMore: boolean
}

interface Invitation {
  _id: string
  email: string
  tenantId: string
  status: "pending" | "accepted" | "declined"
  createdAt: string
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [inviting, setInviting] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteResult, setInviteResult] = useState<{ email: string } | null>(null)
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    const token = localStorage.getItem("token")
    const userData = localStorage.getItem("user")

    if (!token || !userData) {
      router.push("/")
      return
    }

    setUser(JSON.parse(userData))
    fetchNotes(token)
    fetchSubscriptionStatus(token)
    fetchInvitations(token)
  }, [router])

  const fetchNotes = async (token: string) => {
    try {
      const response = await fetch("/api/notes", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setNotes(data.notes)
      }
    } catch (error) {
      toast({ title: "Error fetching notes", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchSubscriptionStatus = async (token: string) => {
    try {
      const response = await fetch("/api/subscription/status", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setSubscriptionStatus(data)
      }
    } catch (error) {
      console.error("Error fetching subscription status:", error)
    }
  }

  const fetchInvitations = async (token: string) => {
    try {
      const response = await fetch("/api/invitations", { headers: { Authorization: `Bearer ${token}` } })
      if (response.ok) {
        const data = await response.json()
        setInvitations(data.invitations)
      }
    } catch (error) {
      // ignore
    }
  }

  const handleCreateNote = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const token = localStorage.getItem("token")
    if (!token) return

    const formData = new FormData(e.currentTarget)
    const title = formData.get("title") as string
    const content = formData.get("content") as string

    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content }),
      })

      const data = await response.json()

      if (response.ok) {
        setNotes([data.note, ...notes])
        setShowCreateForm(false)
        toast({ title: "Note created successfully!" })
        fetchSubscriptionStatus(token)
      } else {
        toast({ title: "Error creating note", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error creating note", variant: "destructive" })
    }
  }

  const handleUpdateNote = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingNote) return

    const token = localStorage.getItem("token")
    if (!token) return

    const formData = new FormData(e.currentTarget)
    const title = formData.get("title") as string
    const content = formData.get("content") as string

    try {
      const response = await fetch(`/api/notes/${editingNote._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content }),
      })

      const data = await response.json()

      if (response.ok) {
        setNotes(notes.map((note) => (note._id === editingNote._id ? data.note : note)))
        setEditingNote(null)
        toast({ title: "Note updated successfully!" })
      } else {
        toast({ title: "Error updating note", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error updating note", variant: "destructive" })
    }
  }

  const handleDeleteNote = async (noteId: string) => {
    const token = localStorage.getItem("token")
    if (!token) return

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        setNotes(notes.filter((note) => note._id !== noteId))
        toast({ title: "Note deleted successfully!" })
        fetchSubscriptionStatus(token)
      } else {
        const data = await response.json()
        toast({ title: "Error deleting note", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error deleting note", variant: "destructive" })
    }
  }

  const handleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const token = localStorage.getItem("token")
    if (!token) return

    setInviting(true)
    setInviteResult(null)
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      })

      const data = await response.json()
      if (response.ok) {
        setInviteResult({ email: data.invitation.email })
        setInviteEmail("")
        toast({ title: "Invitation sent", description: `Invite created for ${data.invitation.email}` })
        fetchInvitations(token)
      } else {
        toast({ title: "Invite failed", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Invite failed", variant: "destructive" })
    } finally {
      setInviting(false)
    }
  }

  const handleAcceptInvitation = async (invitationId: string) => {
    const token = localStorage.getItem("token")
    if (!token) return
    try {
      const response = await fetch(`/api/invitations/${invitationId}/accept`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (response.ok) {
        if (data.token) {
          localStorage.setItem("token", data.token)
        }
        if (data.user) {
          setUser(data.user)
          localStorage.setItem("user", JSON.stringify(data.user))
        }
        toast({ title: "Invitation accepted" })
        const effectiveToken = data.token || token
        fetchInvitations(effectiveToken)
        fetchNotes(effectiveToken)
        fetchSubscriptionStatus(effectiveToken)
      } else {
        toast({ title: "Failed to accept invitation", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Failed to accept invitation", variant: "destructive" })
    }
  }

  const handleUpgrade = async () => {
    const token = localStorage.getItem("token")
    if (!token) return

    try {
      const response = await fetch("/api/subscription/upgrade", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json()

      if (response.ok) {
        toast({ title: "Upgraded to Pro successfully!" })
        // Save fresh auth token and user from server to ensure Pro rights immediately
        if (data.token) {
          localStorage.setItem("token", data.token)
        }
        if (data.user) {
          setUser(data.user)
          localStorage.setItem("user", JSON.stringify(data.user))
        } else {
          const updatedUser = { ...user!, subscription: "Pro" as const }
          setUser(updatedUser)
          localStorage.setItem("user", JSON.stringify(updatedUser))
        }
        const effectiveToken = data.token || token
        fetchSubscriptionStatus(effectiveToken)
      } else {
        toast({ title: "Error upgrading", description: data.error, variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error upgrading", variant: "destructive" })
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/")
  }

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Notes Dashboard</h1>
            <p className="text-muted-foreground">
              {user.email} • {user.tenantId} • {user.role}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={user.subscription === "Pro" ? "default" : "secondary"}>
              {user.subscription === "Pro" && <Crown className="w-3 h-3 mr-1" />}
              {user.subscription}
            </Badge>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Subscription Status */}
        {subscriptionStatus && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Subscription Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p>
                    Notes: {subscriptionStatus.noteCount}
                    {subscriptionStatus.noteLimit && ` / ${subscriptionStatus.noteLimit}`}
                  </p>
                  {subscriptionStatus.subscription === "Free" && (
                    <p className="text-sm text-muted-foreground">Upgrade to Pro for unlimited notes</p>
                  )}
                </div>
                {subscriptionStatus.subscription === "Free" && user.role === "Admin" && (
                  <Button onClick={handleUpgrade}>
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade to Pro
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invite User (Admin only) */}
        {user.role === "Admin" && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Invite User</CardTitle>
              <CardDescription>Invite a Member to your tenant. They will join upon acceptance.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInvite} className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label htmlFor="invite-email">Email</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="user@example.com"
                    required
                  />
                </div>
                <Button type="submit" disabled={inviting}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  {inviting ? "Inviting..." : "Invite"}
                </Button>
              </form>
              {inviteResult && (
                <div className="mt-3 text-sm">
                  <p>
                    Invitation created for <strong>{inviteResult.email}</strong>.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Pending Invitations for current user */}
        {invitations.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center"><Mail className="w-4 h-4 mr-2" /> Pending Invitations</CardTitle>
              <CardDescription>Accept an invitation to join that company.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {invitations.map((inv) => (
                  <div key={inv._id} className="flex items-center justify-between border rounded-md p-3">
                    <div>
                      <div className="font-medium">{inv.tenantId}</div>
                      <div className="text-sm text-muted-foreground">Invited as member to {inv.tenantId}</div>
                    </div>
                    {inv.status === "pending" ? (
                      <Button size="sm" onClick={() => handleAcceptInvitation(inv._id)}>
                        <Check className="w-4 h-4 mr-2" /> Accept
                      </Button>
                    ) : (
                      <Badge>{inv.status}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create Note Button */}
        <div className="mb-6">
          <Button onClick={() => setShowCreateForm(true)} disabled={!subscriptionStatus?.canCreateMore}>
            <Plus className="w-4 h-4 mr-2" />
            Create Note
          </Button>
          {!subscriptionStatus?.canCreateMore && (
            <p className="text-sm text-muted-foreground mt-2">
              You've reached your note limit. Upgrade to Pro to create more notes.
            </p>
          )}
        </div>

        {/* Create Note Form */}
        {showCreateForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Create New Note</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateNote} className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" name="title" required />
                </div>
                <div>
                  <Label htmlFor="content">Content</Label>
                  <Textarea id="content" name="content" rows={4} required />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Create</Button>
                  <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Edit Note Form */}
        {editingNote && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Edit Note</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateNote} className="space-y-4">
                <div>
                  <Label htmlFor="edit-title">Title</Label>
                  <Input id="edit-title" name="title" defaultValue={editingNote.title} required />
                </div>
                <div>
                  <Label htmlFor="edit-content">Content</Label>
                  <Textarea id="edit-content" name="content" rows={4} defaultValue={editingNote.content} required />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Update</Button>
                  <Button type="button" variant="outline" onClick={() => setEditingNote(null)}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Notes List */}
        <div className="grid gap-4">
          {notes.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No notes yet. Create your first note!</p>
              </CardContent>
            </Card>
          ) : (
            notes.map((note) => (
              <Card key={note._id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{note.title}</CardTitle>
                      <CardDescription>Created: {new Date(note.createdAt).toLocaleDateString()}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditingNote(note)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDeleteNote(note._id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{note.content}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
