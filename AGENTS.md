# guitaraki

A simple way to learn music. React + Vite + TypeScript. Bilingual English / Greek.

## Conventions

- Prefer early returns with negative `if` checks.
- Comments start lowercase.
- Keep UI clean and pale/fresh; palette tokens are `ink`, `paper`, `sand`, `clay`, `amber`, `sea`.
- Brand name `guitaraki` stays untranslated.
- UI chrome and content are bilingual via `src/i18n`. Tags and enums stay English ids; labels are localized.
- Do not invent new top-level navigation without updating this glossary.

## Glossary

| Term | Meaning |
| --- | --- |
| **Main switch** | The Theory / Practice control with a sliding underline. Desktop: header. Mobile: bottom bar. Code: `MainSwitch`. |
| **Language switch** | The EN / ΕΛ control with a sliding underline, absolutely positioned on the far right of the header. Code: `LanguageSwitch`. |
| **Theory** | Lessons / subjects (left list + right article on desktop). Greek: Θεωρία. |
| **Practice** | Song grid with filters, then song detail / player. Greek: Εξάσκηση. |
| **Create** | Practice subpage to record, trim, and stack backing-track takes. Route: `/practice/create`. Entry: **Create your own** on the Practice list. Greek: Φτιάξε το δικό σου. |
| **Action buttons** | The Create-page mix controls above the track lanes: start (play/pause all), go to beginning, and loop. |
| **Tools** | Metronome icon absolutely positioned on the right of the Practice tab, in the header and the mobile bottom bar. Opens the Tools page (metronome and tuner). Code: `ToolsIcon`, `ToolsView`. |
| **Subject** | A Theory lesson (`src/data/subjects.ts`), e.g. Tuning / Κούρδισμα. |
| **Song** | A Practice catalog card (`src/data/songs.ts`) with title, description, tags. |
| **Track** | An audio piece inside a song project (`src/data/project.ts`): backing or riff. |
| **Tag** | Free-text topic id on songs/riffs (`pentatonic`, `arpeggio`). Localized for display only. |
| **Locale** | `en` \| `el`, persisted as `guitaraki-locale`. |
