const { MongoClient } = require("mongodb")
const bcrypt = require("bcryptjs")
require("dotenv").config()


const MONGODB_URI = process.env.MONGODB_URI 

async function seedDatabase() {
  const client = new MongoClient(MONGODB_URI)

  try {
    await client.connect()
    const db = client.db("saas_notes")

    // Create collections with indexes
    await db.createCollection("tenants")
    await db.createCollection("users")
    await db.createCollection("notes")

    // Create indexes for multi-tenancy and performance
    await db.collection("users").createIndex({ email: 1, tenantId: 1 }, { unique: true })
    await db.collection("users").createIndex({ tenantId: 1 })
    await db.collection("notes").createIndex({ userId: 1, tenantId: 1 })
    await db.collection("notes").createIndex({ tenantId: 1 })

    // Seed tenants
    const tenants = [
      { _id: "acme", name: "Acme", createdAt: new Date(), updatedAt: new Date() },
      { _id: "globex", name: "Globex", createdAt: new Date(), updatedAt: new Date() },
    ]

    await db.collection("tenants").insertMany(tenants)

    // Seed users
    const hashedPassword = await bcrypt.hash("password123", 12)
    const users = [
      {
        email: "admin@acme.com",
        password: hashedPassword,
        role: "Admin",
        tenantId: "acme",
        subscription: "Pro",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        email: "user@acme.com",
        password: hashedPassword,
        role: "Member",
        tenantId: "acme",
        subscription: "Free",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        email: "admin@globex.com",
        password: hashedPassword,
        role: "Admin",
        tenantId: "globex",
        subscription: "Pro",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        email: "user@globex.com",
        password: hashedPassword,
        role: "Member",
        tenantId: "globex",
        subscription: "Free",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    await db.collection("users").insertMany(users)

    console.log("Database seeded successfully!")
  } catch (error) {
    console.error("Error seeding database:", error)
  } finally {
    await client.close()
  }
}

seedDatabase()
