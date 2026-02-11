NotionMD - Local-first note-taking app with Notion-like blocks and Obsidian-like links.

## Features

- Block-based editor (Notion-style)
- Bidirectional links with backlinks (Obsidian-style)
- Local Markdown storage
- SQLite metadata index
- Full-text search
- Dark mode support

## Tech Stack

- **Frontend:** React + TypeScript + TipTap
- **Backend:** Tauri (Rust)
- **Storage:** Markdown files + SQLite
- **Styling:** Tailwind CSS

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri-dev

# Build for production
npm run tauri-build
```

## Architecture

- Notes are stored as Markdown files in the selected vault directory
- Metadata (links, timestamps, search index) is stored in SQLite
- Real-time sync between files and database
- Auto-save with debounce