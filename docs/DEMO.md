# Live Demo — 3 Actors Side by Side

For the project demonstration you can show **Student, Instructor, and Admin at the same time**,
in three browser tabs, without ever logging in/out or refreshing.

## Why this needs subdomains

The session is a single host-only cookie (`lumina_session`). Every tab on
`localhost:3000` shares that one cookie, so logging in as a second actor would
overwrite the first. To keep three sessions alive at once, each actor runs on its
**own host** — which gets its **own cookie jar**:

| Actor | URL |
|-------|-----|
| Student | `http://student.localhost:3000` |
| Instructor | `http://instructor.localhost:3000` |
| Admin | `http://admin.localhost:3000` |

`*.localhost` automatically resolves to your machine in Chrome, Edge and Firefox —
no hosts-file editing required. **Use Chrome or Edge for the demo.**

## One command

```bash
npm run demo
```

This starts the dev server and, once it's ready, opens the three tabs above. Each tab
hits `/demo/login?as=<actor>` and is **auto-signed-in** as that actor, then lands on its
dashboard. Leave them open — the sessions persist (7-day cookie). Press `Ctrl+C` to stop.

## Manual alternative

Start the server and open the three URLs yourself:

```bash
npm run dev
```

- Student → http://student.localhost:3000/demo/login?as=student
- Instructor → http://instructor.localhost:3000/demo/login?as=instructor
- Admin → http://admin.localhost:3000/demo/login?as=admin

Or just open each subdomain and log in normally with the seeded accounts
(`student@ / instructor@ / admin@lumina.edu`, password `password123`).

## Notes

- `/demo/login` is **development-only** — it returns 404 when `NODE_ENV=production`,
  so this convenience never ships to a real deployment.
- If a tab shows "Demo user not found", seed the database first: `npm run db:reset`.
- The three tabs are fully independent: act as the instructor (create a quiz),
  switch to the student tab and take it, then switch to the admin tab — no re-login.
