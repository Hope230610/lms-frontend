# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Vue 3 frontend application for a Library Management System (LMS). Communicates with a backend API at `http://127.0.0.1:8080`.

## Tech Stack

- **Framework**: Vue 3 (Composition API with `<script setup>`)
- **Build Tool**: Vite 7.2.4
- **State Management**: Pinia 3.0.4 (with persisted state)
- **Router**: Vue Router 4.6.4
- **UI Framework**: Element Plus 2.13.1
- **HTTP Client**: Axios 1.13.2
- **CSS**: SASS with Element Plus customization

## Commands

```bash
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # Build for production
npm run preview  # Preview production build
```

Note: No lint or test scripts are configured.

## Architecture

### Role-Based Routing

Two main layouts with different roles:
- `/admin/*` - Admin dashboard (ADMIN role)
- `/user/*` - User-facing pages (USER role)

Routes are protected by navigation guards in `/src/router/index.js`.

### API Integration

All API modules live in `/src/api/`:
- `auth.js` - Authentication (login, register, logout)
- `book.js` - Book CRUD and collections
- `borrow.js` - Borrowing, renewal, returns
- `admin.js` - Admin user/book/borrow management
- `user.js` - User profile operations

The Axios instance in `/src/utils/request.js` handles:
- Automatic JWT Bearer token injection from Pinia store
- 401 error handling with auto-redirect to `/login`
- Element Plus toast notifications

### State Management

`/src/store/user.js` manages authentication state (token, user info) with persistence.

## Code Conventions

- Use Composition API with `<script setup>` syntax
- Path alias `@` maps to `src/` (configured in `vite.config.js` and `jsconfig.json`)
- Components auto-imported via `unplugin-vue-components` (Element Plus included)
- API response format: `{ code: 1, data: ..., message: "..." }`

## Styling

Global styles in `style.css`. Primary color: `#42b983` (Element Plus theme override).
