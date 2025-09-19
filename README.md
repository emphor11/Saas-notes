# SaaS Notes Application

A multi-tenant SaaS notes application built with Next.js, MongoDB, and JWT authentication.

## Features

- **Multi-tenant Architecture**: Strict data isolation between Acme and Globex tenants
- **Role-based Access Control**: Admin and Member roles with different permissions
- **Subscription Management**: Free plan (3 notes max) vs Pro plan (unlimited notes)
- **JWT Authentication**: Secure token-based authentication
- **CRUD Operations**: Full notes management with tenant isolation
- **Responsive UI**: Clean, modern interface built with shadcn/ui

## Tech Stack

- **Frontend**: Next.js 14, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, MongoDB
- **Authentication**: JWT with bcryptjs
- **UI Components**: shadcn/ui, Radix UI
- **Database**: MongoDB with multi-tenant collections

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB instance (local or cloud)

### Installation

1. Clone the repository
2. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

3. Set up environment variables:
   \`\`\`bash
   cp .env.example .env.local
   \`\`\`
   
   Update the following variables in `.env.local`:
   \`\`\`
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_super_secret_jwt_key
   \`\`\`

4. Seed the database:
   \`\`\`bash
   npm run seed
   \`\`\`

5. Start the development server:
   \`\`\`bash
   npm run dev
   \`\`\`

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Default Users

After seeding, you can login with these test accounts:

**Acme Tenant:**
- Admin: `admin@acme.com` / `password123`
- Member: `user@acme.com` / `password123`

**Globex Tenant:**
- Admin: `admin@globex.com` / `password123`
- Member: `user@globex.com` / `password123`

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### Notes
- `GET /api/notes` - List all notes (tenant-scoped)
- `POST /api/notes` - Create new note
- `GET /api/notes/[id]` - Get specific note
- `PUT /api/notes/[id]` - Update note
- `DELETE /api/notes/[id]` - Delete note

### Subscription
- `GET /api/subscription/status` - Get subscription status
- `POST /api/subscription/upgrade` - Upgrade to Pro

### Admin
- `GET /api/users` - List all users in tenant (Admin only)

### Health
- `GET /api/health` - Health check endpoint

## Security Features

- **Tenant Isolation**: All data operations are scoped to the user's tenant
- **Role-based Permissions**: Members can only access their own notes, Admins can access all notes in their tenant
- **JWT Authentication**: Secure token-based authentication with expiration
- **Password Hashing**: Passwords are hashed using bcryptjs
- **CORS Configuration**: Proper CORS headers for API access

## Deployment

This application is ready to deploy on Vercel:

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

## License

MIT License
