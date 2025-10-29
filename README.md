# Timestripe React

An open-source time and goal management tool inspired by Timestripe, built with React + TypeScript + Vite, featuring local-first architecture with IndexedDB storage and optional Supabase cloud sync.

## Features

- **📅 Time Horizons System** - Manage goals across different time scales (Days, Weeks, Months, Years)
- **🎯 Hierarchical Goals** - Create nested sub-goals with unlimited depth
- **📊 Multiple Views** - Switch between Horizons, Calendar, Progress, Workspace, and Insights views
- **🔄 Offline-First Sync** - Local IndexedDB storage with optional cloud sync via Supabase
- **🎨 Modern UI** - Clean, responsive interface with dark/light theme support
- **🖱️ Drag & Drop** - Intuitive goal reordering and time management with drag-and-drop
- **📱 Workspace Management** - Organize goals into separate workspaces
- **📈 Progress Tracking** - Visualize goal completion and activity logs

## Tech Stack

- **Frontend**: React 19 + TypeScript 5
- **Build Tool**: Vite 5
- **Styling**: Sass/SCSS with CSS Modules
- **State Management**: React Context API
- **Local Storage**: IndexedDB
- **Cloud Sync**: Supabase (optional)
- **Drag & Drop**: dnd-kit
- **Date Handling**: Native JavaScript Date API with custom utilities

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/timestripe-react.git
cd timestripe-react
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The app will open automatically at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The production build will be output to the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Architecture Overview

### Data Flow (Unidirectional)

```
IndexedDBService → DataService → DataContext → Components
                                     ↓
                              SyncOutboxService → SupabaseSyncService → Supabase
```

**Key Principles:**
- **Single Source of Truth**: All data operations go through `DataContext` methods
- **No Direct Access**: Components must not directly call `DataService` or `IndexedDBService`
- **Automatic State Sync**: `DataContext` automatically refreshes the `goals` array
- **Optimistic Updates**: Local operations succeed immediately; sync failures don't rollback

### Context Provider Hierarchy

```tsx
NotificationProvider
  └─ SettingsProvider
      └─ AuthProvider
          └─ SyncProvider
              └─ DataProvider
                  └─ App Components
```

### Time Dimensions System

Goals are organized using an "incremental time fields" design:

```typescript
interface BaseGoal {
  plannedYear: number          // Required: all goals have a year
  plannedMonth?: number        // Optional: month-level goals (1-12)
  plannedWeek?: number         // Optional: week-level goals (week number in year)
  plannedDay?: Date           // Optional: day-level goals
}
```

**Horizons Views:**
- `days` - Daily view within a week
- `weeks` - Weekly view within a month
- `months` - Monthly view within a year
- `years` - Multi-year view

### Goal Hierarchy System

```typescript
interface Goal {
  parentId?: string      // Parent goal ID
  childrenIds: string[]  // Array of child goal IDs
  level: number         // 0=root, 1=first level child...
  customOrder?: number  // Custom sort order after user drag
}
```

### Sync Mechanism (Outbox Pattern)

**Offline-First Design:**
1. Local operations immediately write to IndexedDB
2. Operations are queued in `sync_outbox` (operation types: `upsert` / `delete`)
3. When online, `SupabaseSyncService` batch-pushes the queue
4. Queue is cleared on success; preserved on failure for retry

**Sync States:**
- `idle` - No active sync
- `syncing` - Sync in progress
- `error` - Sync failed
- `offline` - Offline mode

## Project Structure

```
src/
├── components/          # UI components
│   ├── horizons/       # Horizons view components
│   ├── calendar/       # Calendar view components
│   ├── progress/       # Progress view components
│   ├── insights/       # Insights view components
│   ├── workspace/      # Workspace view components
│   ├── layout/         # Layout components
│   └── goal/           # Goal-related components
├── contexts/           # React contexts
│   ├── DataContext.tsx
│   ├── AuthContext.tsx
│   ├── SyncContext.tsx
│   └── SettingsContext.tsx
├── services/           # Business logic services
│   ├── IndexedDBService.ts
│   ├── DataService.ts
│   ├── SyncOutboxService.ts
│   └── SupabaseSyncService.ts
├── hooks/              # Custom React hooks
│   └── goal/          # Goal-related hooks
├── utils/              # Utility functions
│   ├── dateUtils.ts
│   ├── goalSorting.ts
│   ├── goalFilters.ts
│   └── crossColumnDrag.ts
├── types/              # TypeScript type definitions
└── styles/             # Global styles and SCSS modules
```

## Key Components

### Layout Components
- **PrimaryIconBar** - Left navigation bar (Horizons / Calendar / Progress / Workspace / Insights)
- **SecondarySidebar** - Secondary sidebar (view switching, favorite goals)
- **MainContent** - Main content area (renders views based on activeModule and activeView)
- **RightAmbientBar** - Right ambient bar (time navigation, settings)

### View Components
- **Horizons Views** - Day/Week/Month/Year column components
- **Calendar View** - Calendar grid with goal visualization
- **Progress View** - Goal completion tracking
- **Insights View** - Data analytics and insights
- **Workspace View** - Workspace management interface

### Goal Components
- **GoalCard** - Goal card with expand/collapse for sub-goals
- **GoalEditModal** - Goal editing modal
- **GoalMoreOptionsMenu** - Additional goal actions menu

## Development Guidelines

### State Management Rules
- **Never maintain goal state copies in components** - Always read from `DataContext.goals`
- **Never directly modify goals array** - Use `DataContext` methods like `updateGoal`, `deleteGoal`
- **Goal edit modals** - Query goals by `selectedGoalId` from the `goals` array to avoid state desync

### Time Field Handling
- **Creating goals**: Use `createGoalTimeFields(defaultDate, horizon)` to auto-generate time fields
- **Date conversion**: IndexedDB Date objects need conversion on read (see `IndexedDBService._dateToISOStrings`)
- **Week calculation**: Use `dateUtils.getWeekOfYear(date)` for ISO 8601 compliant week numbers

### Drag & Drop Sorting
- **Local sorting**: Update `customOrder` field immediately after drag
- **Cross-column drag**: Update both `customOrder` and time fields (`plannedDay`/`plannedWeek` etc.)
- **Hierarchy drag**: Use `moveGoalToParent` method to auto-handle `parentId` and `level` updates

### Performance Optimization
- **Virtualize long lists**: Consider virtual scrolling for goal lists over 50 items
- **Memoization**: Use `useMemo` to cache sorted and filtered goal lists
- **Batch updates**: Use `useOptimizedUpdates` hook to reduce re-renders

## Database Schema

### IndexedDB Stores
- `goals` - Goals storage (indexes: `createdAt`, `completed`, `parentId`, `level`, `workspaceId`)
- `activityLogs` - Activity logs (indexes: `timestamp`, `type`, `entityType`, `workspaceId`)
- `workspaces` - Workspaces (indexes: `createdAt`)
- `sync_outbox` - Sync queue (indexes: `updatedAt`, `entity`, `op`, `entityId`)
- `sync_state` - Sync state (key-value store)

### Supabase Tables
- `goals` - Goals table (corresponds to IndexedDB `goals`)
- `activity_logs` - Activity logs table
- `workspaces` - Workspaces table

## Configuration

### Supabase Setup (Optional)

To enable cloud sync:

1. Create a Supabase project at https://supabase.com
2. Create the required tables using the schema in `database/schema.sql` (if provided)
3. Add your Supabase credentials to the app settings

The app works fully offline without Supabase configuration.

## Scripts

- `npm run dev` - Start development server (port 3000, auto-open browser)
- `npm run build` - Type check + production build (outputs to dist/)
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint checks
- `npx tsc --noEmit` - Type check only without generating files

## Testing & Debugging

- Use React DevTools to inspect Context state
- IndexedDB data viewable in Browser DevTools → Application → IndexedDB
- Sync queue status: `syncOutboxService.getStats()` returns pending count and last error
- Network simulation: DevTools → Network → Throttling for offline scenarios

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
