# The Roam Report — Full-Stack Travel Blog Platform

An editorial travel-magazine blogging platform built with React, TypeScript, Tailwind CSS, Express, and PostgreSQL. Inspired by the **Creative Travel Blog (Community)** layout, it pairs a calm warm-canvas magazine reading experience with full user authentication, story authoring, draft/publish workflows, image uploads, and community comments.

---

## Key Features

- **Editorial Magazine Design**: Responsive split-pane desktop layout (`The Roam Report` sky-blue masthead sidebar + scrollable story canvas), floating pill navigation bar, accessible mobile drawer, terracotta featured story hero, 2-column story cards, and mountain-ridge footer.
- **Authentication & Security**: User registration, login, and logout powered by `bcryptjs` password hashing, JWT tokens stored in `httpOnly` cookies (plus `Authorization: Bearer` support), and strict ownership checks on posts and comments.
- **User Profiles**: Author profiles (`/authors/:username`) and private writer dashboard (`/profile`) with display name, avatar upload/URL, bio, location, published stories, and drafts.
- **Story Management**: Create, edit, save as draft, publish/unpublish, and delete travel stories with title, excerpt, cover image upload or preset, category, tags, location, coordinates, auto-calculated reading time, and live markdown preview.
- **Discovery & Filtering**: Home page featured highlight, recent stories, category filters, search, and paginated `/articles` archive with tag and keyword filtering.
- **Community Comments**: Logged-in readers can add, edit, and delete their own comments on any published story.
- **Contact Desk**: Validated editorial contact form backed by PostgreSQL persistence.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, React Router, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express 5, TypeScript, Zod validation, `bcryptjs`, `jsonwebtoken`, `multer`, `sanitize-html`, `helmet`
- **Database**: PostgreSQL (`pg` for external PostgreSQL servers, plus embedded `@electric-sql/pglite` PostgreSQL engine out-of-the-box for zero-config local startup)

---

## Project Structure

```
.
├── .env.example              # Environment variable template
├── package.json              # Root scripts (dev, build, db:migrate, db:seed)
├── server/
│   └── src/
│       ├── config.ts         # Environment configuration
│       ├── app.ts            # Express app & middleware
│       ├── index.ts          # Server startup & auto-migrate/seed
│       ├── db/
│       │   ├── index.ts      # PostgreSQL Pool / PGlite client
│       │   ├── migrate.ts    # SQL migration runner
│       │   ├── seed.ts       # Sample writers, categories, tags, 8 stories & comments
│       │   └── migrations/001_init.sql
│       ├── middleware/       # Auth, error handling, image upload
│       ├── routes/           # REST endpoints (auth, users, posts, comments, categories, contact, uploads)
│       └── utils/            # Sanitization, slugification, reading time
└── client/
    ├── public/images/        # Local editorial travel photographs & writer avatars
    └── src/
        ├── api/client.ts     # Fetch wrapper & error parser
        ├── context/          # AuthContext
        ├── components/       # Layout, Navbar, Sidebar, PostCard, ArticleBody, CommentsSection, Footer
        └── pages/            # Home, Articles, PostDetail, About, Contact, Login, Register, Profile, PostEditor
```

---

## Setup & Running Locally

### 1. Install Dependencies

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` (already pre-configured for zero-config local PostgreSQL via PGlite):

```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Backend API server port |
| `NODE_ENV` | `development` | `development` or `production` |
| `DATABASE_URL` | `pglite://./data/roam-report-pg` | Local embedded PostgreSQL path, or `postgresql://user:pass@localhost:5432/roam_report` for external PostgreSQL |
| `JWT_SECRET` | *(dev key)* | Secret used to sign JWT session tokens |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the frontend |
| `AUTO_SEED` | `true` | Automatically runs migrations & seeds sample posts if `posts` is empty |

### 3. Database Migration & Seed Commands

```bash
# Apply PostgreSQL SQL migrations
npm run db:migrate

# Seed demo writers, categories, tags, 8 travel stories, and comments
npm run db:seed
```

### 4. Start Development Servers

```bash
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000/api`

### 5. Production Build

```bash
npm run build
NODE_ENV=production npm start
```

---

## Demo Writer Accounts (Seeded)

All three seeded writers share the password `RoamPass123!`:

| Display Name | Email | Username |
|---|---|---|
| Clara Lindqvist | `clara@roamreport.blog` | `clara` |
| Mateo Alvarez | `mateo@roamreport.blog` | `mateo` |
| Sora Takahashi | `sora@roamreport.blog` | `sora` |

---

## REST API Documentation

Base URL: `/api`

### Health
- `GET /api/health` — Returns service and active database driver status (`postgres` or `pglite`).

### Authentication
- `POST /api/auth/register` — Register a new user (`username`, `email`, `password`, `displayName`, optional `bio`, `location`). Sets `httpOnly` cookie and returns `{ token, user }`.
- `POST /api/auth/login` — Authenticate with `{ emailOrUsername, password }`. Sets `httpOnly` cookie and returns `{ token, user }`.
- `POST /api/auth/logout` — Clears the session cookie.
- `GET /api/auth/me` — *(Auth required)* Returns the currently authenticated user.

### Users & Profiles
- `GET /api/users/:identifier` — Public author profile (by `id` or `username`) and their published posts (includes drafts if viewing own profile).
- `GET /api/users/me/posts` — *(Auth required)* Returns all posts (published + drafts) owned by the current user.
- `PATCH /api/users/me` — *(Auth required)* Updates `displayName`, `avatarUrl`, `bio`, and `location`.

### Posts
- `GET /api/posts` — Paginated list of published posts. Query params: `page`, `limit`, `category` (slug), `tag` (slug), `q` (search), `featured` (`true`/`false`), `author` (`username` or `id`).
- `GET /api/posts/:slugOrId` — Full post detail by `slug` or numeric `id`, including `author`, `category`, `tags`, and `relatedPosts`.
- `POST /api/posts` — *(Auth required)* Create a new post (`title`, `excerpt`, `coverImage`, `body`, `categoryId`, `tags[]`, `location`, `coordinates`, `readingTime`, `status`: `'draft' | 'published'`, `featured`).
- `PATCH /api/posts/:id` — *(Auth required, Author only)* Update an existing post or toggle draft/published status. Returns `403` for non-authors.
- `DELETE /api/posts/:id` — *(Auth required, Author only)* Delete a post. Returns `403` for non-authors.

### Comments
- `GET /api/posts/:postId/comments` — List comments for a post ordered chronologically.
- `POST /api/posts/:postId/comments` — *(Auth required)* Add a comment (`body`).
- `PATCH /api/comments/:id` — *(Auth required, Owner only)* Edit own comment. Returns `403` for non-owners.
- `DELETE /api/comments/:id` — *(Auth required, Owner only)* Delete own comment. Returns `403` for non-owners.

### Categories, Tags, Uploads & Contact
- `GET /api/categories` — List all categories with published post counts.
- `GET /api/tags` — List all tags with published post counts.
- `POST /api/uploads` — *(Auth required)* Multipart upload (`image` field, max 5MB, JPG/PNG/WebP/AVIF); returns `{ url }`.
- `POST /api/contact` — Submit a contact message (`name`, `email`, `subject`, `message`).

### Error Format

All API errors return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable explanation",
    "details": {
      "fieldName": ["Field-specific error message"]
    }
  }
}
```
