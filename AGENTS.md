# guitaraki

A simple way to learn music. React + Vite + TypeScript. Bilingual English / Greek.

## Conventions

- Prefer early returns with negative `if` checks.
- Comments start lowercase.
- Keep UI clean and pale/fresh; palette tokens are `ink`, `paper`, `sand`, `clay`, `amber`, `sea`.
- Dots popup menus use a vertical ellipsis (`MoreIcon`).
- Brand name `guitaraki` stays untranslated.
- UI chrome and content are bilingual via `src/i18n`. Tags and enums stay English ids; labels are localized.
- Do not invent new top-level navigation without updating this glossary.

## Glossary

| Term | Meaning |
| --- | --- |
| **Main switch** | The Theory / Practice / Tools control with a sliding underline. Desktop: header. Mobile: bottom bar. Code: `MainSwitch`. |
| **Language switch** | The EN / ΕΛ control with a sliding underline, absolutely positioned on the far right of the header. Code: `LanguageSwitch`. |
| **Auth control** | Header control left of the language switch. Logged out: **Log in**. Logged in: rounded profile button with **Log out** in the menu. Code: `AuthControl`. |
| **Theory** | Lessons / subjects (left list + right article on desktop). Greek: Θεωρία. |
| **Practice** | Song grid with filters, then song detail / player. Greek: Εξάσκηση. |
| **Create** | Practice subpage to record, trim, and stack backing-track takes. Route: `/projects/create`. Saved sessions reopen at `/projects/:id`. Entry: **Create new** on the Practice list. Greek: Δημιουργία νέου. The title row has a hidden project menu with export and delete. |
| **Action buttons** | The Create-page mix controls above the track lanes: start (play/pause all), go to beginning, loop, revert, and save. |
| **Tools** | Main-switch tab for the tuner and metronome. Route: `/tools`. Greek: Εργαλεία. Code: `ToolsView`. |
| **Login** | Email/password sign-in. Route: `/login`. Header entry when logged out. Greek: Σύνδεση. Code: `AuthView`. |
| **Register** | Email/password sign-up. Route: `/register`. Greek: Εγγραφή. Code: `AuthView`. New accounts must confirm email before login. |
| **Auth callback** | Lands the email confirmation link. Route: `/auth/callback`. Code: `AuthCallbackView`. |
| **Subject** | A Theory lesson (`src/data/subjects.ts`), e.g. Tuning / Κούρδισμα. |
| **Song** | A Practice catalog card (`src/data/songs.ts`) with title, description, tags. |
| **Saved backing track** | A logged-in user's saved Create session. Listed on Practice under **Your backing tracks**. Greek: Τα projects σου. |
| **Notes** | Collapsible free-text section at the bottom of a Create project. Click the textarea to edit. Greek: Σημειώσεις. |
| **Track** | An audio piece inside a song project (`src/data/project.ts`): backing or riff. |
| **Track loop** | Small loop-icon toggle on a Create track. Off by default (one take). On: the track card has a dashed `sea` border and the track keeps playing while the next take is recorded. While recording, looped lanes show the arranged boxes, including empty frames, and loop that pattern if the new take runs longer. After that take is kept, looped tracks add only the whole filled repeats that fit the timeline, unless the track already has empty frames. Hover: **Mark the track as a loop**. |
| **Empty frame** | Same-length box on a Create track that plays as a pause. Extra boxes can stay empty, be filled later with the take, or be followed by more repeats. Greek: Κενό πλαίσιο. |
| **Tag** | Free-text topic id on songs/riffs (`pentatonic`, `arpeggio`). Localized for display only. |
| **Locale** | `en` \| `el`, persisted as `guitaraki-locale`. |
