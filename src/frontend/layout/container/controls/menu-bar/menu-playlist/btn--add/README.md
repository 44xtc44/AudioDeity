# Component Layout Documentation: `btn--add` (Create Playlist & Add Tracks Sheet)

## 1. Overview & Architecture

The `btn--add` view is a self-contained, mobile-first bottom sheet rendered via vanilla TypeScript (`renderAddTracksSheet(container: HTMLElement)`). It dynamically constructs its DOM tree inside a single anchor element (`#bottom-sheet`), keeping trigger buttons decoupled from internal sheet state and storage operations.

- **Entry Signature:** `renderAddTracksSheet(container: HTMLElement): Promise<void>`
- **DOM Strategy:** Pure dynamic DOM creation (`document.createElement`) with event-driven state synchronization (`playlist:tracks-added` dispatched on `window`).
- **Storage Architecture:** Dual-layer persistence using **OPFS (Origin Private File System)** for raw audio binaries and **IndexedDB** for playlist metadata, track ordering, and descriptions.
- **Color Tokens:** Inherits the application's high-contrast dark palette:
  - Base Input Surface: `#121212`
  - Elevated Sheet Surface: `#1a1a1a` (with `1px solid #2e2e2e` top border)
  - Track Row Surface: `#1c1c1c` (Selected state: `#17261c`)
  - Primary Accent / Confirmation: `#22c55e`
  - Primary Text: `#f3f4f6`
  - Muted Metadata / Secondary Text: `#9ca3af`

---

## 2. Core Functional Capabilities

- **Dynamic DOM Construction:** Builds and mounts 4 vertical structural zones (`header`, `inputGroup`, `listWrapper`, `footer`) directly into the provided anchor node without external template dependencies.
- **Playlist Naming with Smart Fallback:** Provides a text input (`playlistNameInput`) that automatically populates with the first uploaded filename (extension stripped) if left blank by the user, while preserving manual edits (`userEditedName` flag).
- **Multi-Select Audio Ingestion:** Supports selecting multiple local audio files (`<input type="file" accept="audio/*" multiple>`) alongside pre-existing library candidates (`TrackItem[]`).
- **Dual-Phase Activity Indicators:** Embeds two reusable `createProgressBar()` instances—one above `+ Browse Device Audio` for Stage 1 file inspection, and one above the primary submit CTA for Stage 2 OPFS binary streaming and IndexedDB metadata writes.
- **Thumb-Friendly Mobile UX:** Uses generous vertical padding (`0.75rem–0.85rem`), full-width interactive tap targets, isolated internal list scrolling (`max-height: 38vh`), and a pinned bottom confirmation button within the natural thumb zone.
- **UI Lockout Guard:** Disables all interactive controls (`playlistNameInput`, `fileInput`, `submitBtn`, `closeBtn`) during asynchronous OPFS/IndexedDB writes to prevent mid-transaction interruption.

---

## 3. Structural Hierarchy & DOM Tree

```text
container (#bottom-sheet)
├── .sheet-header                   [Zone 1: Context & Dismissal]
│   ├── h2.sheet-title              ("Add to Playlist")
│   └── button.sheet-close-btn      ("✕" — clears DOM & removes .is-open)
│
├── .sheet-input-group              [Zone 2: Naming & File Ingestion]
│   ├── input.sheet-text-input      (Playlist name + auto-fallback)
│   └── .upload-zone
│       ├── .upload-status          (Stage 1 Progress Bar — file reading)
│       └── label.file-drop-btn     ("+ Browse Device Audio" + hidden file input)
│
├── .sheet-track-list               [Zone 3: Scrollable Multi-Select List]
│   └── .sheet-track-row (×N)       (role="checkbox", toggles .is-selected)
│       ├── .sheet-track-info
│       │   ├── span.sheet-track-title
│       │   └── span.sheet-track-meta
│       └── span.sheet-checkbox
│
└── .sheet-footer                   [Zone 4: Storage Progress & Primary CTA]
    ├── .upload-status              (Stage 2 Progress Bar — OPFS / IndexedDB write)
    └── button.sheet-submit-btn     ("Create Playlist (N Tracks)")
```

---

## 4. Layout & Component Matrix

| Zone / Element           | CSS Class                   | Layout & Sizing                                                                  | Interactive Behavior                                                   | State / Storage Role                                                       |
| :----------------------- | :-------------------------- | :------------------------------------------------------------------------------- | :--------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| **Header Row**           | `.sheet-header`             | `flex`, `space-between`, `align-center`, bottom padding `1rem`                   | Close button (`✕`) clears `container.innerHTML` and removes `.is-open` | Locked (`disabled`) during Stage 2 DB write                                |
| **Playlist Name Box**    | `.sheet-text-input`         | `100%` width, `0.7rem 0.85rem` padding, `8px` radius, `#121212` bg               | Focus border shifts to `#22c55e`; tracks manual edits via `oninput`    | Auto-fills from `files[0].name` if unedited; defaults to first track title |
| **Stage 1 Status Bar**   | `.upload-status` _(top)_    | `4px` pill bar (`#27272a` track / `#22c55e` fill) + `0.72rem` label              | Hidden (`display: none`) until `fileInput.onchange` triggers           | Displays file read progress (`Reading X/Y`)                                |
| **File Picker Button**   | `.file-drop-btn`            | `100%` width block, `0.75rem` padding, `1px dashed #3f3f46`, `8px` radius        | Opens native OS multi-file audio picker (`accept="audio/*"`)           | Prepends `TrackItem` items with `File` refs to `availableTracks`           |
| **Track List Container** | `.sheet-track-list`         | `flex-direction: column`, `gap: 0.45rem`, `max-height: 38vh`, `overflow-y: auto` | Independently scrollable; prevents sheet overflow on small viewports   | Re-renders via internal `renderRows()` without resetting sheet inputs      |
| **Track Candidate Row**  | `.sheet-track-row`          | `flex`, `space-between`, `0.75rem 0.9rem` padding, `8px` radius, `#1c1c1c` bg    | Toggles `.is-selected` (`#17261c` bg + `#22c55e` border) on tap        | Adds/removes `track.id` in `selectedIds` (`Set<string>`)                   |
| **Stage 2 Status Bar**   | `.upload-status` _(footer)_ | `4px` pill bar + `0.72rem` label stacked above submit CTA                        | Activates on `submitBtn.onclick`; shows error state on catch           | Tracks streaming binary writes to OPFS & IndexedDB commit                  |
| **Primary Submit CTA**   | `.sheet-submit-btn`         | `100%` width, `0.85rem` padding, `8px` radius, `#22c55e` bg, `#090d0a` text      | Disabled (`#27272a`) when `selectedIds.size === 0`                     | Writes files to OPFS, dispatches `playlist:tracks-added`, closes sheet     |

---

## 5. Data Models & Event Contract

### `TrackItem` Interface

```typescript
export interface TrackItem {
  id: string;
  title: string;
  duration: string;
  file?: File; // Held in memory until submitBtn writes to OPFS
  opfsPath?: string; // Stored in IndexedDB after OPFS write completes
  source?: string; // Optional remote stream URL
}
```

### Trigger Integration (UI Selector Button)

Trigger buttons require no state parameters or callbacks—only the bottom sheet anchor element:

```typescript
const bottomSheet = document.getElementById('bottom-sheet')!;

addBtn.onclick = () => {
  bottomSheet.classList.add('is-open');
  renderAddTracksSheet(bottomSheet);
};
```

### Global Completion Event (`playlist:tracks-added`)

Subscribe once at application startup to react when a user completes playlist creation inside the sheet:

```typescript
window.addEventListener('playlist:tracks-added', (event: Event) => {
  const { playlistName, tracks } = (
    event as CustomEvent<{ playlistName: string; tracks: TrackItem[] }>
  ).detail;
  // Refresh main playlist view or reload from IndexedDB
});
```
