# Digiclub

A web app where a football club keeps its messages, training sessions and player fitness in one place, with a different view for each role.

![The coach's home page: who is available, reported fatigue and upcoming sessions](docs/images/coach.png)

The interface is in Italian, because I built it to show to Italian clubs.

## Why I built it

A player feels a niggle during the week and the coach finds out on Sunday, in the warm-up. The meeting time changes, but the message has already scrolled out of sight in the group chat.

Digiclub is a working demo built around those two problems.

![On the phone: the player reports a niggle, the physio receives it and the coach sees that the player is at risk](docs/images/report.png)

After training, the player answers two questions. The physio gets the body part and how bad it is, while the coach only sees that the player is at risk. The medical reason stays private.

An important message stays at the top until the person it was sent to taps "Ho letto" (I've read it). The sender can see who is missing and remind only those people.

## Planning a training session

The team manager can schedule a whole week in one go. The coaches then open a session and build its programme from a list of drills, in the order they will run, and split the available players into balanced teams.

The fitness coach can slot their own work into that programme. The goalkeeping coach writes a separate one, which outfield players never see.

![The programme editor: drills in order, each with its start time, duration and notes](docs/images/programme.png)

## Try it

The home page starts two guided tours of about two minutes each. You can also enter as any of the nine roles, from sporting director to player, and look around: squad selection, medical area, GPS data, gym plans with 38 exercises.

A link is enough to change the club's name and colour, for example `?club=Real%20Borgo&colore=7A1432`.

## How it's made

React 19, TypeScript and Vite. I used no UI or chart library: the only third-party parts of the interface are the icons and the typeface.

- Permissions live in one place, [`vista.ts`](src/dominio/vista.ts), and pages receive data that is already filtered. A test goes through all 32 people in the club and checks that medical details reach only those allowed to read them.
- The rules in [`src/dominio`](src/dominio) are pure functions with no React in them. They take the current state and return a new one.
- Saving to the browser goes through a [small interface](src/archivio/archivio.ts) that a server could replace.
- 446 tests cover rules and pages, and 40 more run in a real browser with Playwright. Those open every menu item of every role at three widths, from phone to desktop.

## Run it

You need Node.js 20.19, 22.13 or later.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Runs the tests on rules and pages |
| `npm run e2e` | Runs the browser tests (uses Microsoft Edge) |
| `npm run build` | Builds the files for static hosting into `dist` |

## Limits

The players and almost all the staff have the names of real people. Their injuries, medical notes, fitness data and messages are made up and say nothing about those people. The club is invented too, and the date is fixed at 17 December 2026.

Everything lives in the browser: two devices don't share data and a skilled user can get around the permissions, so don't enter real data. The exercise advice is for demonstration too.

A real version would need accounts, permissions checked by a server and health data handled in line with the GDPR.

## Author

Designed and developed by [Feeeerro](https://github.com/Feeeerro), co-authored by Claude.

Third-party material is listed in [LICENZE.md](LICENZE.md).
