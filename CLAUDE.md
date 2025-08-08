# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is "OpenHorizons" - a free, open-source alternative to Timestripe, built as a React application. It's a time and goal management tool that connects long-term life vision with daily tasks through a unique multi-column interface.

## Project Status

**Currently in planning phase** - The project exists as a comprehensive Product Requirements Document (PRD) but the React application has not yet been implemented. The codebase currently contains only the PRD documentation.

## Key Architecture (from PRD)

### Core Application Structure
- **Primary Icon Bar**: Leftmost narrow navigation with icons for Horizons, Calendar, Progress
- **Secondary Text Sidebar**: Context-sensitive navigation that changes based on selected module
- **Main Content Area**: Multi-column views for different time granularities
- **Right Ambient Bar**: Visual decoration area

### Main Features to Implement
1. **Horizons Module**: Multi-column time management (Hours, Days, Weeks, Months, Years)
2. **Calendar Module**: Traditional month grid view
3. **Progress Module**: Activity log and analytics
4. **Curation System**: Pinned items, Favorites, Boards
5. **Time Block Planning**: Embedded time scheduling within day views

### Data Architecture Considerations
- **Local-first**: Prioritize IndexedDB for local storage
- **Self-hostable**: Design for easy deployment (Docker support planned)
- **No registration required**: Core functionality should work without accounts

## Technology Stack (Planned)

Based on the project name and requirements:
- **Frontend**: React (implied by project name)
- **Build Tool**: Vite or Create React App (to be determined)
- **State Management**: React Context or Redux (to be determined)
- **Styling**: CSS-in-JS or Tailwind CSS (to be determined)
- **Storage**: IndexedDB for local data persistence

## Development Commands

Since this is a new project without package.json yet, the standard React commands will likely be:
- `npm install` - Install dependencies
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run linting
- `npm run test` - Run tests

## Important Implementation Notes

1. **Performance Focus**: The multi-column horizontal scrolling and time block drag-and-drop must be highly optimized for smooth interactions
2. **Visual Fidelity**: Should closely match Timestripe's visual design and interaction patterns
3. **Responsive Design**: Must work across different screen sizes while maintaining the multi-column layout
4. **Data Synchronization**: All views (day/week/month/year) should reflect real-time changes

## File Structure (Planned)

Based on the PRD, expect a structure like:
```
src/
├── components/
│   ├── layout/          # Primary Icon Bar, Sidebar, Main Content
│   ├── horizons/        # Multi-column time views
│   ├── calendar/        # Month grid view
│   ├── progress/        # Activity log and analytics
│   └── curation/        # Pinned items, Favorites, Boards
├── hooks/               # Custom React hooks
├── stores/              # State management
├── utils/               # Helper functions
├── services/            # Data persistence logic
└── styles/              # Global styles and theme
```

## References

The complete feature specifications and UI requirements are documented in `prd.md` (Chinese language). This document contains detailed interface specifications, user workflows, and technical requirements that should be consulted during implementation.