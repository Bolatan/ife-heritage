# Ilé-Ifẹ̀ Heritage
Independent Android heritage archive and editorial studio by Tech Trends. This project does not share the pall database, deployment or repository.

## Run locally
Prerequisites: Node 22+, MongoDB Atlas (a separate database and user), Expo Go development device for a compatible SDK or a development build.
```
npm ci
cp server/.env.example server/.env
cp admin/.env.example admin/.env
cp mobile/.env.example mobile/.env
```
Set a dedicated MongoDB URI, a random JWT secret (32+ characters), seed administrator email/password (14+ characters), and your allowed admin origin. Never commit secrets. For a physical Android device use the reachable HTTPS API address, not localhost.
```
npm run seed --workspace server
npm run dev --workspace server
npm run dev --workspace admin
npm run start --workspace mobile
```
The seed command inserts missing records safely; it does not overwrite editorial changes. Remove ADMIN_PASSWORD from runtime configuration after seeding. Bundled public records are usable without the API; an online refresh replaces the local SQLite snapshot, keeping bookmarks separately.

## Architecture
- Expo SDK 54, React Native and TypeScript, Android application ID ng.com.opensourcenet.ifeheritage
- Express, MongoDB native driver, GridFS, Zod validation, bcrypt and JWT.
- React/Vite admin with editor and reviewer roles. Saving moves a record to review. Reviewer publication requires linked evidence and a source classification. Audit events record changes; archived entries are excluded from public endpoints.
- HTTPS source references, six quarter categories, 13 historical settlements, related biographies and family records; no guessed family affiliation.
- Groq guide retrieves matching published evidence only (archive fallback without key). Model answers still require human judgment.
- SQLite offline snapshot, English/Yorùbá interface and translation fallback, device text-to-speech, filters, bookmarks, sharing, source links, quizzes and nomination submissions. Device speech voice availability depends on installed TTS engines.
- Admin media upload requires a licence/permission note. Published media only is publicly readable; no copyrighted images have been bundled. Exact map coordinates are optional and must be verified before publication.

## Content stewardship
The initial archive contains short, original source-linked summaries rather than comprehensive historical research. The records marked oral tradition represent a reported tradition, not a verified chronology. The six quarter records need substantial further local interviews. Non-indigene birthplace alone is not proof of ancestry; the Peju Johnson record remains in review. The available online palace succession page contains conflicting numbering and omissions, so the starter archive intentionally does not manufacture a full 51-entry list. The archive includes Moremi and Luwo with appropriate uncertainty. Yoruba translations are partial and should be checked by a fluent editor. Published source links are not evidence of formal palace or family approval. Media rights, consent, oral testimony, family histories and private sacred sites require review. Content targets (300+ biographies, 51 Oonis, 100 compounds, 500 quiz questions) remain editorial work.

## Verify
```
npm test
npm run typecheck
npm run build
npm run android:export
```
CI repeats the checks. Android export verifies the Metro JavaScript/asset bundle; it is not an APK or Android device test.

## APK build
Create an Expo account/project, then:
```
cd mobile
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile preview
```
The preview profile builds an installable APK; production builds an AAB for Play Store. Ensure EXPO_PUBLIC_API_URL is configured for the selected EAS environment. Configure Android signing via Expo. The optional manually dispatched GitHub workflow requires EXPO_TOKEN and an initialized EAS project. No Play Store listing, signing credentials or APK are included.

## Deployment
Deploy the admin workspace as Vite static site (build from monorepo root, output admin/dist). Run the API on a persistent Node host (Render or equivalent); build from root with npm ci and npm run build --workspace server; start from server with npm start. Set MONGODB_URI, MONGODB_DB, JWT_SECRET, ADMIN_ORIGIN, and optional GROQ_API_KEY. Configure TLS at the host. Seed once using the command above. Do not use the pall database or its secrets. Large media uploads require host body/time limits compatible with the 15 MB application cap.

## Remaining production requirements
No live Atlas, EAS, Groq or Google Play credentials were available. Validate authentication and media flows against a real staging database, review security and privacy, test on Android hardware, configure verified release signing, add push notification delivery (announcements currently use the synced archive), expand bilingual content and media licensing. Production features not yet implemented include scheduled push, detailed revision history, analytics beyond content counts, automated family consent collection, video streaming/range requests, full map/virtual tours, user accounts on mobile and server-managed quiz content.
