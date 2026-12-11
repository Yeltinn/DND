# The Four Nations — a campaign toolkit

Six linked web pages your whole party opens from one link. Nothing to
install and no accounts to make: each person enters the party key once per
device, and from then on everything updates live for everyone at once.

| Page | File | What it's for |
|---|---|---|
| **The Hearth** | `dashboard.html` | The campaign at a glance: what's new, recaps, the purse, backups and the lock |
| **Session Log** | `index.html` | When we play — availability, confirming, quest log |
| **The Codex** | `codex.html` | What we know — people, places, factions, lore |
| **The Atlas** | `map.html` | Where it happened — an interactive map |
| **The Board** | `quests.html` | Quests and their steps, rumours, party votes, clocks and what we finished |
| **Downtime** | `downtime.html` | What everyone does between sessions, and questions for the DM |

Two free services make this work:
- **Firebase** — Firestore stores the data and pushes updates to everyone in real time. Firebase Authentication quietly signs each device in (anonymously: no emails, no passwords), which is what lets the database itself tell the party from strangers
- **GitHub Pages** — hosts the pages so they have real URLs to share

Setup is about 15 minutes, one time only, plus ten more to lock it down
([Locking it down](#locking-it-down)). Google Calendar sync is optional and
adds roughly another 15.

Every page works on phones and desktop, and can be added to a phone's home
screen, where it opens like an app with its own icon. Share
**`dashboard.html`** as your main link — it's the natural front door.

## The look

Each page opens on its own drawn scene, flat-shaded and crisp, in the spirit
of the show:

| Page | Scene | What it shows |
|---|---|---|
| The Hearth | A camp at night | On a session day the fire's lit and whoever's coming sits round it |
| Session Log | The Jasmine Dragon, on a Ba Sing Se street | It opens up on a session day, with whoever's free at the counter |
| The Codex | A lamplit library | How much the party knows, counted on the shelves |
| The Atlas | A war table | The party's map, spread out under the lamps |
| The Board | A notice wall under the lanterns | One poster for each quest in hand |
| Downtime | An air temple above the clouds | Somewhere quiet between sessions |

Every person and creature in them is an original design rather than a
character from the show. The icons are one drawn set across every page —
the four elements, a teacup for the Session Log, a lantern for holidays —
instead of emoji, so they look the same on every phone. Anyone whose device
asks for reduced motion gets the scenes standing still.

The scenes follow the clock where you are: **dawn, day, dusk and night**, with
sunrise and sunset worked out roughly for the season (and for the southern
hemisphere, if that's where your device's time zone is). The library window
shows the sky outside, the air temple lights its windows after dark, and the
Hearth's fire burns low until it's session day. To see a scene at another
hour, add `?tod=night` (or `dawn`, `day`, `dusk`) to a page's address.

---

# What you actually edit

**One file: `config.js`.** Every page reads its settings from it, so when a
newer version of the pages comes along you replace the `.html` files and
leave `config.js` alone. Your Firebase details and party list are never
overwritten again.

Three more files are shared by every page and travel with them: `fn-core.js`
(start-up, sign-in and the parts every page uses), `fn-theme.css` (the shared
look) and `fn-icons.svg` (the icons). You don't edit those; just upload them
alongside the pages, and replace them whenever you replace the pages.

```js
window.FN_CONFIG = {
  firebaseConfig: { apiKey: "PASTE_ME", authDomain: "PASTE_ME.firebaseapp.com", … },
  ROSTER: ["Ren", "Altaan", "Juzou", "Yanchu", "Me Homaa"],
  GOOGLE_CLIENT_ID: "PASTE_ME",
  SHARED_CALENDAR_ID: "PASTE_ME"
};
```

| Setting | What to put there | Required? | Where it comes from |
|---|---|---|---|
| `firebaseConfig` | The six values from your Firebase project | **Yes** | Step 1 below |
| `ROSTER` | Your party's names, in quotes, comma-separated | **Yes** | You. Just type them |
| `GOOGLE_CLIENT_ID` | OAuth client ID, ends `.apps.googleusercontent.com` | No | Part 3, step 3 |
| `SHARED_CALENDAR_ID` | Calendar ID, usually ends `@group.calendar.google.com` | No | Part 3, step 5 |

**Coming from an older version?** The older pages kept these values inside
each `.html` file. Open your current live `index.html`, copy the values
from its `firebaseConfig` block (and the two Google lines, if you used
them) into `config.js` once, then upload `config.js` alongside the new
pages. That's the last time you'll need to.

**About `PASTE_ME`:** every unset value ships as the literal text `PASTE_ME`.
Pages check for it on load and show a ⚠️ notice saying what's missing,
rather than breaking. The two Google values can stay `PASTE_ME` forever if
you don't want calendar sync.

Keep the quotes and commas when you replace a value:

```js
  GOOGLE_CLIENT_ID: "123456789-abc.apps.googleusercontent.com",
//                  ↑ quotes stay                            ↑  ↑ comma stays
```

If a page says **"config.js is missing"**, it wasn't uploaded next to the
pages. If it says **"config.js has a typo"**, a quote or comma went astray.
The browser console (F12) names the exact line.

---

# Part 1 — Getting it online

## Step 1 — Create a free Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and sign in with any Google account.
2. Click **Add project**, give it any name (e.g. "session-log"), and finish the wizard (you can disable Google Analytics — not needed).
3. In the left sidebar, click **Build → Firestore Database → Create database**.
   - Choose **Start in test mode** for now. Test mode lets anyone in and switches itself off after 30 days; [Locking it down](#locking-it-down) replaces it with rules that only let your party in. Do that before the 30 days are up.
   - Pick any region close to your party.
4. Back in the project overview, click the **`</>`** (web) icon to register a new web app. Give it any nickname. You do **not** need Firebase Hosting — skip that checkbox.
5. Firebase shows you a `firebaseConfig` object like this:
   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "session-log-xxxxx.firebaseapp.com",
     projectId: "session-log-xxxxx",
     storageBucket: "session-log-xxxxx.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef"
   };
   ```
   Copy the whole block.
6. While you're in the console: **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.** This is what lets each device sign in without an account. It does nothing until you lock the campaign, but it has to be on by then.

## Step 2 — Paste it into config.js

Open `config.js` in any text editor (Notepad is fine) and copy each value
from the block Firebase showed you into the matching line:

```js
  firebaseConfig: {
    apiKey: "AIza...",
    authDomain: "session-log-xxxxx.firebaseapp.com",
    projectId: "session-log-xxxxx",
    storageBucket: "session-log-xxxxx.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
  },
```

Save. Every page picks it up from there.

## Step 3 — Set your party roster

In the same file:

```js
  ROSTER: ["Ren", "Altaan", "Juzou", "Yanchu", "Me Homaa"],
```

Edit this list to match your party. These names populate the "Adventuring
as" dropdown and drive the RSVP tracking (the app knows someone hasn't
responded because it knows who's expected). The DM is **not** in this list:
at the door they choose *The DM*.

Apostrophes, accents and spaces are all fine ("O'Brien", "Zoë", "Me Homaa").
Three things aren't: a slash in a name, the name "DM" (kept for the DM), and the
same name twice. If one slips in, the pages leave it out and say which one, so
you can fix it in `config.js`.

## Step 4 — Put it online with GitHub Pages

1. Go to [github.com](https://github.com) and create a free account if you don't have one.
2. Click **New repository**. Name it anything (e.g. `session-log`), set it **Public**, click **Create repository**.
3. Click **Add file → Upload files**, drag in **everything in the download**: the six `.html` files, `config.js`, `fn-core.js`, `fn-theme.css`, `fn-icons.svg`, `fn-lore.js`, `four-nations-map.svg`, `manifest.webmanifest`, `icon.svg`, `icon-192.png` and `icon-512.png`. Then — importantly — scroll down and click **Commit changes**. Uploading without committing does nothing.
4. Go to **Settings → Pages**. Under "Build and deployment", set **Source** to `Deploy from a branch`, branch `main`, folder `/ (root)`. Save.
5. Wait a minute, then refresh that page — it shows your live URL, like:
   ```
   https://yourusername.github.io/session-log/
   ```

That's your permanent link. Paste it in Discord and you're done.

> **Troubleshooting:** if the page loads but says "Firebase isn't set up
> yet", the `config.js` on GitHub still has the `PASTE_ME` placeholders —
> your edit didn't get committed. Open `config.js` on the GitHub website
> itself to check. GitHub Pages can take a couple of minutes to update, and
> browsers cache for up to ten more, so try a hard refresh
> (Ctrl/Cmd+Shift+R).
>
> Use the hosted link rather than opening the files from your computer:
> signing in and the keys need a real `https://` address to work.
>
> If a page says **"fn-core.js is missing"**, the shared files didn't go up
> with the pages: upload `fn-core.js`, `fn-theme.css` and `fn-icons.svg` next
> to them.

---

# Part 2 — Using it

## Getting around

Every page carries a **page selector in the top-left corner**. Tap it for a
menu of all six pages — The Hearth, Session Log, Codex, Atlas, The Board,
Downtime —
with the one you're on highlighted. It shrinks to just the icon on phones.

That selector is the only navigation you need; the pages don't repeat it at
the bottom. The Hearth also has tiles through to everything, and its panels
link straight to the page they're summarising.

**Search everything.** Press **Ctrl + K** (**⌘K** on a Mac) on any page, or
choose **Search everything** at the top of the page menu. Type a few letters of
anything (an entry, a quest, a pin, a downtime action, a page) and press Enter
to go straight to it. It only ever finds what you're allowed to see: no hidden
entries, no unrevealed passages, no one else's private notes.

**Nothing you're writing gets lost by accident.** If you've typed into a form
(a new entry, a quest, a downtime action, a pin) and then press Escape, click
outside it or press ×, it asks before throwing the writing away; so does
leaving the page. Saving closes it as normal. Someone else changing the board
or the map while you write doesn't disturb your form either.

**What's new is marked.** When someone else adds to a page since you last
looked (a codex entry, a quest, a reveal, a recap), that page gets a gold count
in the selector's menu, and a dot shows on the selector itself. Opening the page
clears it. Your own doings never count, and a brand-new device starts counting
from its first visit rather than flagging everything at once.


### Identity

Once the campaign is locked, the first time you open the app on a device it
asks who you are and for the party key. After that the device remembers you,
and your name is fixed on every page, so nobody can just pick yours from the
list.
(The DM can still pick any name, to post on someone's behalf.)

Using a second device, say a laptop as well as your phone? The new one waits
at the door until you tap **Let it in** on the banner that appears on a
device you're already signed in on, or the DM lets it in for you. It carries
on by itself the moment it's let in.

In an open campaign (before locking), pick your name from the **Travelling
as** dropdown instead; it's remembered on your device. With **✦ DM's eyes**
on, the DM gets a free-text name field there instead of the dropdown.

### Marking availability

Each day is split into **eight two-hour slots** from 8 AM to midnight.

- **Click a single day** to open it and mark yourself free ✓ or busy ✕ per slot.
- **Click and drag across several days** to bulk-mark them all free or busy at once — good for "I'm away all next week".
- Clicking your own vote again clears it.

Colours show the party's overall answer per slot: **Favourable winds** (mostly
free), **The balance wavers** (split), **The path is blocked** (mostly busy),
**The spirits are silent** (nobody's answered).

### Usual Hours (recurring availability)

**🔁 My Usual Hours** in the footer opens a weekday × time-slot grid. Tap cells
to cycle blank → ✓ free → ✕ busy, then save. These are *standing* answers that
fill in automatically on every matching weekday — set "free Friday nights" once
and stop re-voting every week.

Standing answers show as dashed chips with the repeat mark. **Marking a specific day always
overrides them**, so if you're normally free Friday but not *this* Friday, just
mark that one day.

### Best times coming up

Until a session is confirmed, a **Best times coming up** box sits above the
calendar. It looks at the next three weeks and, for each day, finds the best
run of two to four slots in a row, then shows the top three: when, and how
many of the party are free for all of it ("Everyone's free", or "4 of 5 free ·
Me Homaa can't"). Standing hours count, and so does the DM's own availability
if they've marked it. Tap one to open that day, where the DM can confirm it with
the ★s. Once a session is confirmed the box gets out of the way.

### Explaining a "no"

Tap anyone's red chip to see why they can't make it, if they left a reason. Tap
your own to add or edit yours. Entirely optional.

### Confirming a session (DM only)

The ★ button on each slot is DM-only. Tap it on **every slot** the session should
cover — picking 6–8 PM and 8–10 PM makes one long session. The banner up top
shows the confirmed date and merged time range.

Confirming on a different day moves the session there. "Clear" cancels it.

### The street outside

The whole Session Log sits on a painted street in Ba Sing Se — the Outer Wall
far off, tiers of green-tiled roofs stepping down toward you, stone buildings,
hanging lanterns that sway, cloth banners, and a crowd drifting past at two
depths in opposite directions. Around 1,275 brushstrokes, in the same style as
everything else.

A dark scrim sits over it so the calendar and text stay readable.

### The Jasmine Dragon

The live scene on the Session Log is the teahouse, drawn as **architecture**:
a two-tier pagoda roof with curved eaves and visible tile courses, an upper
storey with lattice windows, two timber posts framing the open front, a
hanging sign, paper lanterns strung under the eaves, and a plank counter.

Behind it the street runs back in layers — the Outer Wall, rooftops between
here and there, the row opposite, and the shops either side with their own
green-tiled roofs and market stalls at the kerb.

Deliberately **no blur or turbulence filters**: an earlier version textured
everything with a displacement filter and the building dissolved into smoke.
Structure is drawn crisp; texture is scumbled on top, lightly, and never over
an edge.

The building is also drawn as a **solid mass first**, then its roofs and
detail on top. Roofs on their own are thin curved bands, so without the mass
behind them the street showed straight through the middle of the shop.

It has two states and switches itself:

**Shut** — no session confirmed. A wooden shutter is down over the serving
hatch (the lattice windows either side stay visible, just dark), every lantern
is out, windows all down the street are unlit, the stalls are packed away, and
the road is near empty — one or two figures pass slowly. *"The lanterns are dark — no session confirmed for today."*

**Open** — today *is* the confirmed session. The shutters roll up, six paper
lanterns light and sway, the lattice and open front glow amber, steam curls
from the cups, warm light pools onto the road, windows come on all down the
street — near ones bright, far ones faint — the stalls open, the sky warms to
dusk, the teahouse cat on the sign flicks its tail, and the road fills with people passing in
both directions. *"The Jasmine Dragon is open — the tea's on, tonight's the
session."*

Whoever is marked free for the **current hour** appears **at the counter as a
person** — head, hair and shoulders, not a floating symbol. Their robe takes
the colour of their discipline, and skin tone, hair and posture come from
their name, so each player looks like the same character every time. Names sit
on the counter front, clear of the busy frontage above.

### Your character

**🎭 My Character** (top-right of the scene) lets you set a character name,
class and level. The list keeps all the standard classes and adds the
disciplines of the four nations — Waterbender, Earthbender, Firebender,
Airbender, plus Metalbender, Lavabender, Lightningbender, Bloodbender,
Spiritbender, Healer and The Avatar. Your class sets your emblem (benders
carry their element) and the colour of your robe in the scenes.

### Quest Log & session notes

**📜 Quest Log** in the footer lists every session ever confirmed, newest first,
tagged Played or Upcoming.

Tap any entry to write **your own session notes**, and to read the DM's recap
of that session if they've written one. Players only ever see their own
notes. The DM sees theirs plus a read-only view of everyone else's.

In a locked campaign that's enforced by the database: each person's notes are
kept under their own name, where only they and the DM's devices can read
them. In an open campaign they sit in the shared session record and only the
page hides them.

### Calendar extras

- **Past days** are greyed out and can't be voted on.
- **Today** is highlighted in gold.
- **Fri/Sat/Sun** carry a gold tint as usual session nights — purely visual, the DM still picks the actual day.
- **NSW & QLD public holidays** (2026–2027) are marked with a lantern and a teal stripe. Hover for the name and which state(s).
- The page **auto-jumps to the upcoming Friday** on load.
- Use the **year dropdown** to skip ahead. (The month arrows already roll over years on their own.)
- Today and tomorrow show a **3/5 badge** when the party hasn't fully responded, and opening those days names who's missing.

Holiday dates come from nsw.gov.au and qld.gov.au. The late-2027 substitute
dates follow each state's standard pattern but aren't formally gazetted that
far out — worth checking nearer the time. To edit them, find `const HOLIDAYS`
in `index.html`.

---

## On a phone

Everything is built for phones as much as desktop. Worth knowing:

- The calendar drops the names line and shrinks the RSVP badge to a dot below 700px — the day panel still spells out who's missing
- Filter rails scroll sideways rather than stacking into a wall of buttons
- Dialogs take the full screen
- Drag-to-select works by touch on both the calendar and the time slots
- The Atlas supports pinch-to-zoom, and pins stay the same readable size however far you zoom
- On the Session Log, the teahouse counter fills with whoever's coming on a session day
- **Add it to your home screen** (iPhone Safari: Share → Add to Home Screen; Android Chrome: ⋮ → Add to home screen). It opens full-screen with its own icon, straight to the Hearth

### Speed, and patchy connections

Each device keeps its own copy of what it has seen, so a page opens
instantly the second time and keeps working if the connection drops at the
table. Anything changed while offline sends itself once you're back. While
a page is still fetching, a thin bar runs along the top and "nothing here
yet" messages wait, so nobody's told the codex is empty when it's just on
its way.

# Part 3 — Google Calendar Sync (optional)

Lets the DM connect their Google account so confirming a session automatically
creates a real calendar event — and moving or clearing it updates or deletes
that event. Everything else works fine without this.

### 1. Enable the Calendar API

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and sign in.
2. Create a new project (top-left dropdown → **New Project**), or reuse one.
3. Go to **APIs & Services → Library**, search **Google Calendar API**, click **Enable**.

### 2. Configure the consent screen ("Google Auth Platform")

Google reorganised this — it's no longer one "OAuth consent screen" page but
several tabs under **Google Auth Platform**.

1. Go to **APIs & Services → Google Auth Platform** (search the top bar if it's not in the sidebar). Click **Get started**.
2. **App Information** — any app name, pick your email as **User support email**. Next.
3. **Audience** — select **External**. Next.
4. **Contact Information** — your email as developer contact. Next, tick the agreement, then **Continue / Create**.
5. **Data Access** tab → **Add or Remove Scopes** → add `https://www.googleapis.com/auth/calendar.events` → **Update → Save**.
6. **Audience** tab → **Test users → Add Users** → add the Google account of whoever will click "Connect Google Calendar". Add several if DM duties rotate. Save.
7. Still on **Audience**, confirm **Publishing status** is **Testing**. Don't click Publish — that triggers Google's verification review, unnecessary for a private group (Testing allows 100 test users).

### 3. Create an OAuth Client ID

1. **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Application type: **Web application**.
3. Under **Authorized JavaScript origins**, add your GitHub Pages origin exactly, no trailing slash — e.g. `https://yourusername.github.io`. (No redirect URI needed.)
4. **Create**, then copy the Client ID — it ends in `.apps.googleusercontent.com`.

### 4. Paste it in

Find this line in `config.js`:

```js
  GOOGLE_CLIENT_ID: "PASTE_ME",
```

Replace `PASTE_ME` with your Client ID, keeping the quotes and the comma.

> This is a **different value** from the Calendar ID below. If the app still
> says calendar sync isn't configured, it's this line that's unset.

### 5. Point it at a shared calendar

By default events land on the DM's **personal** calendar, which nobody else
sees. Better to use a shared one:

1. In Google Calendar: **Settings → Add calendar → Create new calendar**. Name it (e.g. "Party Sessions").
2. Share it with the party (**Settings for my calendars → [calendar] → Share with specific people**).
3. In that calendar's settings, find **Integrate calendar → Calendar ID** (looks like `abc123@group.calendar.google.com`). Copy it.
4. In `config.js`, replace the `PASTE_ME` in:
   ```js
     SHARED_CALENDAR_ID: "PASTE_ME"
   ```
   with that Calendar ID. Now every DM syncs there automatically and the
   Calendar ID field in the app shows as locked.

**Critical permissions step.** Google authenticates as whoever clicks
"Connect" — not as whoever set this up. The DM's own Google account needs
**"Make changes to events"** on that shared calendar (not just "See all event
details"), or their sync will fail. Add every possible DM there, and add each
of their emails as a **test user** in step 2 as well.

### 6. Use it

Turn on **✦ DM's eyes** and press a ★. The first ★ in a tab opens Google's window
to connect the calendar (or click **Connect Google Calendar** beforehand); approve
access. From then on the ★ buttons and "Clear" create, update, and delete the event
automatically. The banner shows "Synced to Google Calendar" when linked.

Two things to know:
- The connection lasts about an hour per tab. Just click Connect again after that.
  If you close Google's window instead, the session is still confirmed on the
  Session Log; it just doesn't reach the calendar until you connect and press ★ again.
- Only the DM's browser writes to Calendar. Everyone else votes as normal.

**If sync fails:** open your browser console (F12 → Console) and look for a line
starting `Google Calendar create failed`. The message after it says exactly what's
wrong — usually a `403` (the DM lacks write permission on that calendar) or a
`404` (wrong Calendar ID).

---

# Part 4 — The Codex (optional companion page)

`codex.html` is a separate page for campaign knowledge — people, places,
factions, relics, creatures, and lore — organised by the four nations. It is
**completely independent of the scheduler**: different page, different
Firestore collection (`codex`), and it never reads or writes calendar data.

### Setup

1. Nothing to paste: the Codex reads `config.js` like every other page and shares the same Firebase project.
2. Upload `codex.html` to the same repo, alongside the other pages and shared files.
3. Nothing to add to the rules: the rules the Hearth makes already cover every page (see [Locking it down](#locking-it-down)).

It's reachable at `https://yourusername.github.io/your-repo/codex.html`, or
through the page selector in the top-left of any page.

### Using it

- Three views: **Scroll** (the list), **Web** (the connection map) and **Timeline**
- The six circular emblems filter by nation — Water, Earth, Fire, Air, Spirit, or all. Each shows a running count.
- Below that, filter by kind (People, Places, Factions, Relics, Creatures, Lore) and search across every field at once.
- **✎ Inscribe an entry** adds something new. Anyone can add or amend; changes appear live for everyone.
- Entries can be marked **hearsay**, which flags them with a `?` so the party knows what's confirmed and what's just been claimed.
- Your name carries over from the Session Log automatically if you've set it there.

### Starter lore

On the **Lore** filter there's a **Starter lore** card: 32 short pieces of
general lore for an age four or five Avatar cycles before Aang. They cover the
Avatar cycle and the Avatar State, the spirits (Koh, lion turtles, the library
in the desert), where each bending art came from, the four peoples and their
places, and everyday things like tea, Pai Sho, coin and messenger hawks.
Nothing in them exists only in later eras: no Kyoshi, no Dai Li, no war, and the
comet has no name yet. Legends and rumours are marked as hearsay.

**Choose lore** opens the list, grouped by nation, with each piece readable in
full. Untick anything that doesn't fit your campaign, then **Add**. Each piece
goes in as an ordinary entry, tagged `starter lore` and linked to its
neighbours, so it shows in the web view and anyone can edit it or strike it out
afterwards. Anything you skipped (or later delete) stays on offer in a one-line
card, and a piece whose name you already have is left unticked.

The text lives in `fn-lore.js`, if you'd rather edit it before anyone adds it.

### Writing entries faster

- **Skeletons per kind** — choose Person and the detail box fills with *Looks like / What they want / What they're hiding / How we met*. Each kind has its own; Place, Faction, Relic, Creature and Lore all differ. It only fills an empty box, and there's an **insert a skeleton** link if you want it later.
- **Tags** — free text, comma separated, anything you like: `chapter two`, `owes us a favour`, `unresolved`. They show on the entry, they're searchable, and tapping one filters the codex to it.
- **Near-duplicate warning** — start typing a name close to something already written up and it says so, with a link to open the original. Catches "Ba-Sing-Se" against "Ba Sing Se", one-letter typos, and fragments of longer names.

### Quests on an entry

An entry shows **On the board** listing any quest that names it, with its
current state, linking straight through. The Board already let you tie a
posting to entries; this is the same connection read from the other end.

### Keeping a web arrangement

Drag the bubbles into a shape that makes sense — factions clustered, a
timeline left to right — then **Keep this arrangement**. It's saved for the
whole party and survives reloads instead of resettling at random.
**Re-settle** throws it back to the physics and forgets the saved layout.

### Getting around a long codex

Once there are more than a screenful of entries, the list alone stops being
enough. So:

- **The filter bar sticks** to the top as you scroll, so search and the kind filters stay reachable
- **Press `/`** from anywhere to jump into the search box
- **`↑` `↓`** move a highlight down the list, **`↵`** opens the highlighted entry
- **`←` `→`** step to the previous or next entry *without closing the panel*, with a "4 of 27" counter showing where you are in the current filter
- **Just looked at** — a row of chips for the last few entries you opened, so backtracking is one tap
- **Sorting by kind or nation adds headers**, each with a count, turning a wall of entries into sections

### Searching

The codex now uses the same forgiving matcher as the Hearth: partial words
("si" finds Ba Sing Se), any word order, typo tolerance, and results ranked by
relevance rather than alphabetically. What matched is highlighted in each
result, and when only approximate hits exist the count line says so.

Hidden passages stay hidden — they aren't searchable by anyone who can't read
them.

### Sorting

The dropdown on the right of the entry count sorts by A→Z, Z→A, newest or
oldest written, by kind, by nation, or by **most connected** — which surfaces
the people and places everything else hangs off.

### Linking entries together

Two ways, and they work together:

1. **Connected to** — a picker in the entry form listing everything else in the codex. Tap to link or unlink.
2. **[[Double brackets]]** — write `met [[Kuzon]] outside [[Ba Sing Se]]` in the prose and those names become tappable. A name that isn't in the codex yet still shows, greyed and dashed, so it doubles as a list of things worth writing up.

Opening an entry shows **Connected to** (what it points at) and **Referenced
by** (what points at it) — so links are effectively two-way without anyone
having to enter them twice. Tapping through leaves a back link, so you can go
several hops deep and walk back out.

Striking out an entry also removes it from anything that pointed at it, so you
never end up with connections to something that no longer exists.

### The Web

The **Scroll / Web** toggle beside the sort dropdown swaps the list for a
force-directed map of your codex. Every entry is a bubble, coloured by nation
and sized by how many things connect to it, with strands drawn between linked
entries.

It arranges itself: bubbles push apart, links pull together, so clusters form
around the people and places everything else hangs off. Once it has settled it
stops moving (and stops using the computer's power) until you touch it again.
Hovering a bubble dims everything except its immediate connections. Hearsay
entries have a dashed rim.

- **Drag** a bubble to reposition it, or drag empty space to pan
- **Scroll or pinch** to zoom
- **Tap** a bubble to open that entry
- **Re-settle** throws it back into motion if the layout gets tangled

The web respects your filters — narrow to the Fire Nation and you get just
that corner of the map.

### Timeline

Give an entry a **When** label ("Session 12", "100 years ago") and a
**timeline position** number, and it takes its place in the Timeline view.
Entries without a position collect under "Unplaced in time" at the end, so
nothing quietly vanishes.

### Relationship labels

When you link entries, each connection can carry a couple of words saying
what it actually is — "mentor of", "betrayed", "hunts". They show on the
connection chips and are written along the strands in the Web view, which
turns the map from *these things are related* into something you can read.

### Starting an entry from a mention

Write `[[Azula]]` before she's in the codex and the name renders greyed and
dashed. **Tapping it opens a new entry with the name already filled in** —
so your notes quietly build their own to-do list.

### An entry a player keeps to themselves

Every entry has a **Who can read it** setting, and it isn't only the DM's to use:

- **The whole party** — the normal case
- **Just me and the DM** — the entry belongs to whoever wrote it

A private entry is invisible to the rest of the party everywhere: not in the
list, not in search, not through a `[[link]]`, not on a pin or a quest, and
not on the Hearth. **The DM always sees it**, marked as that player's own, so
nothing is hidden from the person running the game.

The point is backstory. Write yours in full, keep it back while it's still
yours to reveal, then press **Tell the party** when the moment comes. Anything
you wrapped in `||bars||` stays hidden even then, and you reveal those pieces
one at a time yourself — the same control the DM has over their own secrets,
in your hands for your own entry.

Told it too early? **Keep it to myself again** puts it back.

> In a locked campaign this is enforced: a private entry is stored under its
> owner's name, where only they and the DM's devices can read it. In an open
> campaign, ownership is just the name in the "Scribed by" dropdown and the
> entry sits in the shared codex, so it keeps a secret from people who aren't
> trying to break it, but it isn't a lock.

### DM view — one key, every page

There's a **✦ DM's eyes** button in the top-right of every page. It unlocks
the DM view on all six pages at once. Clicking it again leaves DM view, and it
lapses when you close the tab, so an unattended laptop doesn't stay unlocked.

**In a locked campaign** it's opened by the **DM key**. Enter it once on each of
the DM's devices and the device remembers it; after that the button just
works. A device without the key can't read the DM's hidden material at all,
so pressing the button on a player's phone gets them nothing but a request
for a key they don't have. To stop a device holding the key, use **Forget the
DM key here** on the desk.

**In an open campaign** it uses the older password lock: whoever clicks it
first sets a password and a security question; after that it asks for the
password, and **Forgotten it?** asks the question and lets you set a new one.
The password is never stored, only a salted PBKDF2 hash of it.

> **Needs an https page.** Signing in, the keys and the password all use the
> browser's WebCrypto API, which isn't available on `file://`. GitHub Pages is
> fine.

### Previewing as a player

Once you're in DM view, a **👁 Preview** button appears at the top. It blinds
you exactly as far as a player is blinded — hidden entries vanish, redacted
passages black out, secret pins and quests disappear, whispers go quiet — while
you stay logged in. An orange bar across the top reminds you, with one click
back.

It follows you between pages, so you can walk the whole app as a player and
check a reveal landed the way you meant before anyone else sees it.

### The desk, on every page

Once you're in DM view a **✎ Desk** button appears, or just press **D**. A panel
slides in from the right — on any of the six pages — carrying:

- **Questions for you** — anything a player asked privately from the Downtime page, each with a box to answer it. Only that player sees your answer. The desk button shows a count while any are waiting.
- **Jot it down** — a one-line box that appends straight onto your prep notes, dated. For when the party says something you want next week and you're in the middle of the Atlas.
- **A name, quick** — three strangers at a time for when the party asks the innkeeper's name: an original name in the sound of each nation (or any), a job, a quirk and something they want. Pick a nation or ask for three more. **Keep** puts one in the codex as a hidden person, ready to reveal, and notes them in your prep. The names are never ones from the stories or the party's own.
- **Prep** — the full notes for the next session, editable in place.
- **Waiting to be revealed** — hidden entries, passages, pins, quests and clocks, with a Reveal button each. Reveals go on the Hearth's "Since you were last here" for everyone.
- **Put it back** — undoes the last thing you revealed, from wherever you are. It remembers what the previous state was, so an accidentally-revealed passage goes back to exactly the passage it was.
- **Flagged for next time** — see below.
- **A word to the party** — post or take down the banner.

It fetches what it needs when you open it rather than holding listeners on
every page, so carrying it around costs nothing until you use it. Escape or a
click outside closes it, and it's hidden entirely from players and while
previewing.

### Flagging things for next session

Codex entries and quest postings have a **⚑ Flag for next session** control in
their DM panel. Flagged things collect in the desk, so as you read through
during the week you can mark what you want in front of you on the night.

### The DM's desk

On The Hearth, below the panels, four things only you can see:

- **A word to the party** — a banner that appears at the top of every page for everyone, until they dismiss it. For *"session moved to 8pm"*.
- **Prep for the next session** — a private agenda tied to that session's date. It prints on the session prep sheet.
- **Waiting to be revealed** — everything currently hidden, in one list: secret entries, unrevealed `||passages||`, hidden pins, DM-only quests. Each with a **Reveal** button, so a post-session reveal is one place instead of four pages. Whispers are listed but not revealable — those are the player's to share.
- **Who's who** — every person in the codex as a card with their gist and your hidden note, for improvising at the table without opening full entries.

The desk hides itself while you're previewing, so it can't spoil the check.

### What DM view unlocks

- **Codex** — hidden entries, hidden notes, and revealing redacted passages
- **Atlas** — hidden pins, and the control to reveal one
- **The Board** — hidden quests and their notes, DM-only clocks, and the controls to make and fill clocks
- **Downtime** — hidden outcome notes
- **The Hearth** — hidden results in search, and DM notes on the printed prep sheet

> **Locked or open makes the difference.** In a locked campaign the DM's
> material is kept apart in the database, and players' browsers never receive
> it, not even by digging in the developer tools. In an open campaign the lock
> only hides things on the page: everything is plain text in a database anyone
> with the project ID can read. See [Locking it down](#locking-it-down).

### Writing an entry

- **Type `[[`** and a list of entries drops down. Keep typing to narrow it, arrow keys to move, Enter or Tab to insert — it closes the brackets for you. If the name isn't in the codex yet you can insert it anyway, and it renders as a to-do you can tap later.
- **Wrap a passage in `||bars||`** to hold it back. Players see a blacked-out bar; you see the text with a marker on it, and clicking reveals that one passage to the party. Click again to take it back.

That last one is for letting a secret out a piece at a time. Write the whole
truth about someone once, then reveal it line by line as the party earns it —
rather than keeping two versions of the entry and remembering to swap them.

Hidden passages are sealed properly: they don't appear in search for anyone
who can't read them, and they're stripped from a backup taken outside DM view.
In a locked campaign the hidden words never leave the DM's side of the
database: players' copies carry blank space where they were. (So a player
can't rewrite an entry's text while it still has passages hidden in it; the
DM can.)

### Portraits, aliases and standing

- **Portrait** — paste any image URL. It shows as a round thumbnail in the list, larger in the entry, and fills the bubble in the web view.
- **Also known as** — comma-separated aliases. They're searchable, and `[[Blue Spirit]]` resolves to Zuko's entry.
- **Standing** — Ally, Neutral, Hostile, Deceased or Unknown, shown as a coloured pip in the list and on the bubble's shoulder. Deceased entries get their name struck through.

### In the margins

Every entry has an annotation section. Anyone can pin their own note —
a hunch, a warning, something they noticed — without touching the entry's
main text. Notes are attributed and visible to the whole party, so they read
like marginalia in a shared book rather than private diaries.

# Part 5 — The Atlas (optional companion page)

`map.html` is an interactive map of the world. Pins can link to codex entries,
so tapping a place on the map tells you what the party knows about it.

### Setup

Same as the Codex: nothing to paste (it reads `config.js`), upload it alongside
the others, and the rules already cover it. Pins live in their own `atlas`
collection.

### The map image

It ships with an **original stylised chart of the four nations** — drawn for
this project. The show's official map is Nickelodeon's copyrighted artwork
and isn't reproduced here.

To use your own instead, click **🗺 Change map** on the page. Two ways in:

- **Choose or drag an image file** — it's shrunk in your browser and stored inline, so there's nothing to host anywhere. Large images step down through 2400 → 900px until they fit.
- **Paste an image link** — any URL to an image on the web.

Whatever you set is saved once and **everyone in the party sees the same
map**. "Back to the drawn map" reverts.

Pin positions are stored as **percentages**, so they stay where they belong
when you swap maps rather than scattering.

### Using it

- **Drag** to roam, **scroll or pinch** to zoom, **Fit to view** to reset
- **✚ Place a pin** then tap the map to drop one. A new pin offers to **write its own Codex entry** at the same time — a Place entry carrying the pin's name, nation and note. Say no and it stays a plain marker.
- **Hover a pin** (or tap it on a phone) for a card with the portrait, kind, nation and summary of whatever it's linked to
- **"Open in the Codex →"** on that card jumps straight to the entry — a real link to `codex.html#<entry>`, so it also works pasted into Discord
- Pins on DM-only entries stay hidden from players, and a guessed link won't open one either

### Kinds of place, and filtering

Every pin carries a drawn icon for what kind of place it is — **Village, City,
Fort, Temple, Camp, Battle, Ruin, Lair, Harbour or Landmark** — so a crowded
map still reads at a glance. The marker takes the nation's colour and the icon
sits inside it. The filter bar above the map narrows by nation and by kind.

Pins already placed before this keep working; anything with an unrecognised
kind falls back to Landmark.

### Pins bound to their entry

An entry created by a pin is **tied to it**. Hide the pin and the entry hides
with it; reveal either and both come back — and it works from both pages, so
the DM can use whichever is to hand. Removing the pin asks whether to take the
entry with it.

That binding only applies to entries a pin actually created. If you link a pin
to an entry that already existed, hiding the pin hides the pin alone — the
entry is someone else's work and stays put.

### Travel routes and "you are here"

**🥾 Route** turns on route mode. The hint line above the map changes to show
you're in it and counts the stops as you go. Tap pins in the order you
travelled and a dashed, marching line joins them with numbered markers.
Tapping the last stop again undoes it. Tap **🥾 Route** a second time to leave
the mode.

Nothing is drawn until there are **at least two stops** — a single tap sets
your starting point but has no line to draw yet. A pulsing amber marker sits on the party's current position
— the latest stop by default.

Stops the viewer can't see are skipped rather than drawn, so a hidden pin
never gives itself away by leaving a line pointing at it.

# Part 6 — Downtime and the Dashboard

Two more pages. Both read `config.js` like the rest, and go in the same repo.

## Downtime (`downtime.html`)

Where the party says what they're doing between sessions, and the DM says how
it went.

- **✎ Declare an action** — pick a kind (Craft, Train, Research, Trade, Carouse, Travel, Rest, Other), give it a line, describe what you're actually doing.
- Actions attach automatically to the **current downtime window** — the stretch before the next confirmed session, read from the Session Log.
- The **DM resolves** each one with up to three things:
  - **How it went** — the outcome, which everyone reads
  - **Just for you** — word meant for the player who declared it, and nobody else
  - **Hidden notes** — the DM's own, seen by no one else at all
- Resolved actions can be reopened and revised.

### Word meant for one player

When the DM writes into **Just for you**, only that player sees it — the rest
of the party gets nothing, not even a hint it exists. The player's own list
marks it **Word for you** so they notice.

It's theirs to do with as they like: **Share it with the party** puts it in
front of everyone, and **Keep it to myself again** takes it back. The DM can
see whether it's been shared. In a locked campaign the word is stored under
that player's name, so it never reaches anyone else's device until they share
it.

Useful for the thing only one character noticed — what the contact said
quietly, what the forge-master recognised about their family, what it cost
them that nobody else saw.
- Filter by awaiting / resolved / mine / everything.
- Players can amend or withdraw their own; the DM can do either to anything.

### Long projects

Forging a blade from a meteorite doesn't happen in one week. When declaring an
action, **How long it takes** can make it a long project: two, three, four, six,
eight or twelve stretches of downtime. It shows a progress clock, the list shows
"2/6", and the DM moves it along with **+ A stretch's progress** whenever a
stretch of downtime passes (or takes one back with **−**). Finishing goes on the
feed; the DM still writes how it turned out.

### Asking the DM privately

In a locked campaign, players get an **Ask the DM** box on the Downtime page,
for rules questions, lore, what their character would know. The question
lands on the DM's desk (on every page), and the answer comes back to that
player alone, under the box. Nobody else sees either.

### Your usual

Declaring the same thing every fortnight gets tedious. **☆ Save as my usual**
keeps the current action as a template, and it appears as a chip at the top of
the form next time — one tap fills in the kind, the line and the detail. Up to
eight per player, each removable with the ×.

**📖 Record in the Codex** appears on any action that has an outcome. It opens
a codex entry pre-filled from what happened — the outcome becomes the entry's
text, and it's stamped with the downtime window it came from. The action then
shows a link to the entry it produced, so a discovery lands where the party
will look for it instead of being retyped.

## The Hearth (`dashboard.html`)

A landing page pulling everything into one view — worth making your default link:

- **A search box across everything** — one query covering the codex, atlas pins, quests, downtime and session notes, grouped by where the hit came from. Respects DM secrecy, so players never see hits inside hidden entries or other people's notes.
- **Since you were last here** — new entries, quests, reveals, recaps, clocks, purse changes and confirmed sessions, newest first, with what's new since your last visit marked. Private things never go on it.
- **Previously, on Four Nations…** — the DM's recap of the last session. The DM writes it with **Write it** after a session; everyone reads it here, and it's kept with that session in the Quest Log. Once there are two or more, **The story so far** opens every recap in order: the campaign read in one go.
- **Clocks** — the Board's countdown clocks, at a glance.
- **The party's purse** — shared gold, silver and copper (add or spend, with a note of what for) and a list of what the party carries and who's holding it. Every change is logged under the purse and on the feed. **Split it** works out each person's even share (ten copper to a silver, ten silver to a gold) and what's left over.
- **The party** — each character, with how many of the played sessions they were marked free for.
- **Security** — whether the campaign is locked, who's signed in, the rules maker and the lock test. See [Locking it down](#locking-it-down).
- A short **welcome** the first time anyone opens the Hearth on a new device, pointing at the three places to start.
- **Next session** with a countdown and who's confirmed, declined, or still silent. Once that date has been played it becomes **Last session**, with a nudge to mark free hours for the next one
- **Where the party stands**, from the Atlas route
- **Lately in the codex** — the six most recent entries
- **Downtime afoot** — what's still awaiting the DM
- **Sessions played** — a running count and the last few
- Tiles through to every other page

### How the search behaves

It runs as you type, after a brief pause, and it is more forgiving than a
plain text match:

- **Partway through a word counts** — "si" finds Ba Sing Se before you finish typing
- **Word order doesn't matter** — "sing ba" finds the same thing as "ba sing"
- **Words can be far apart** — "earth city" matches an entry where those words are sentences apart
- **Typos are tolerated** — "sng", "kingdm" and "ba sing sr" all still find it. When nothing matches exactly it says *"Nothing exact — these are close"* rather than pretending
- **Results are ranked** — an exact name beats a name that starts with your query, which beats a mention buried in the detail
- **What matched is highlighted** in each result

Nonsense still returns nothing, so the fuzziness doesn't make it useless.

### Loose ends

Data rots quietly across six pages, and nobody notices until they go looking.
The Hearth watches for it:

- Codex entries nothing links to, that link to nothing
- Map pins whose codex entry was struck out
- `[[Names]]` written in brackets that were never actually written up
- Downtime declared over a month ago and never resolved
- Quests in hand for two months
- Played sessions nobody wrote a note about

Each shows a count and a link straight to the page that fixes it. When
there's nothing loose, it says so.

### Reminders

Once a session is confirmed, three buttons appear under it:

- **📅 Add to my calendar** — downloads a `.ics` file with alarms a day before and two hours before. This is the reliable one: your phone or computer handles it whether or not this page is open.
- **🔔 Remind me here** — a browser notification the day before. Honest limitation: **it only fires while a tab is open**, because a page with no server can't push to a closed browser. Treat it as a bonus on top of the calendar file.
- **🖨 Session prep** — see below.

### Session prep sheet

Builds a one-page brief for paper rather than screenshotting the screen: who's
coming and who's silent, where the party was left, the last session's notes
(everyone's for the DM, only your own otherwise), downtime still to resolve,
and recent codex entries.

With **✦ DM's eyes** on it also includes DM-only notes and hidden entries — so
print it as the DM for your own copy, and with the toggle off if you're
handing one to a player.

Every page also prints sensibly on its own (Ctrl/Cmd+P) — navigation,
backgrounds and buttons drop away, leaving ink on paper.

# Part 7 — The Board (quests, rumours and votes)

`quests.html` is a corkboard of what the party is chasing.

- **Four states** — Rumour (heard but not chased), In hand, Finished, Lost. The filter row counts each.
- Each posting can carry **who asked**, **what's promised** and **by when**.
- **Tie it to the codex and the atlas** — pick the people and places involved, and the posting links straight through to them.
- One-tap state changes from the posting: *Take it on*, *Mark finished*, *Mark lost*.
- Each posting carries a **nation**, colour-matched to the codex and atlas.
- The DM can post **DM-only** quests and attach hidden notes, same as everywhere else.
- The notice wall at the top carries one poster for each quest in hand.
- **Steps** — a quest can carry a short checklist (one step per line in its form). Anyone can tick steps off, the card shows "2 of 5", the Hearth shows it beside the quest, and the last tick goes on the feed. Rewording the list keeps the ticks on the steps that stayed.
- Links into a quest work: `quests.html#<id>` opens it, which is how quick search and the feed take you there.

### Put it to the party

Where to go next, which job to take, who keeps the jade tile: anyone can ask
the party with **+ Ask the party** (a question and two to six choices). Everyone
votes by tapping a choice, can change their mind, and can tap their choice
again to take the vote back. Each choice shows who picked it. Whoever asked, or
the DM, closes the vote: the winner is marked (or the tie named) and the
decision goes on the feed. Closed votes stay for a while, then step aside. The
Hearth's board card says when a question is waiting for you.

### Clocks

Clocks are for trouble that builds: *the bandits close in*, *the storm
arrives*, *the debt comes due*. The DM makes one with **+ New clock** (a name,
4 to 12 segments, an optional nation colour) and fills a segment with **+** as
things get worse, or takes one back with **−**. Players watch them fill but
can't change them. A clock marked **DM only** stays hidden until the DM
reveals it from the desk.

<a name="security"></a>
<a name="locking-it-down"></a>
# Locking it down

Firebase's **test mode** lets anyone who knows your project ID read and change
everything, and it switches itself off 30 days after the database was made.
When it does, every page shows **"The doors have swung shut"**. Nothing is
lost, but nobody can get in until new rules are published.

Locking it down replaces test mode with rules that only let your party in:

- **Only the party gets in.** Each device signs in anonymously and gives the
  **party key** once. A device without it can't read or change anything, even
  by talking to the database directly.
- **The DM's material is kept apart.** Hidden entries, hidden notes,
  unrevealed `||passages||`, DM-only pins, quests and clocks, and session prep
  live where only a device holding the **DM key** can open them. Players'
  browsers never receive them.
- **Personal things stay personal.** Private codex entries, whispers, session
  notes and questions to the DM are stored under each player's name, readable
  only by that player and the DM.
- **Names are fixed.** Each device is tied to one name, so nobody can just pick
  someone else's from the list. (The party can still change shared things like
  votes and the purse, as before: it's built for a table of friends.)

The keys are checked by Firebase itself. Only a scrambled code of each key
(SHA-256, mixed with your project ID) goes into the rules, so the keys aren't
written down anywhere a player could find them, and they're never in a
backup.

## Doing it

Whoever runs the Firebase project does this once. About ten minutes.

1. **Turn on anonymous sign-in** if you didn't in Step 1: Firebase console →
   **Build → Authentication** → Get started → **Sign-in method** → **Anonymous**
   → Enable → Save.
2. **Upload this version**, all of it (see [Files to upload](#files-to-upload)),
   with your filled-in `config.js`.
3. **Pick two keys.** A **party key** everyone will get (at least 6
   characters), and a **DM key** for the DM alone (at least 10; a few words is
   best). If you aren't the DM, the DM can turn their key into a *code* on the
   Hearth (**Security → For the DM: make your key code**) and send you that
   instead, so you never learn the key itself. Write both keys down somewhere
   safe.
4. **Make the rules.** On the Hearth, open **Security → Make the rules**, type
   the party key and the DM key (or paste the DM's code) and press **Make the
   locked rules**. If test mode has already run out, the "doors have swung
   shut" screen has the same rules maker under **I run the app: show me how**.
5. **Publish them.** Firebase console → **Firestore Database → Rules** → select
   everything there and paste over it → **Publish**.
6. **The DM comes in first.** Reload any page. At **Who goes there?** the DM
   chooses *The DM* and enters the party key and the DM key.
7. **The DM moves the secrets.** On the Hearth: **Security → Move the DM's
   secrets into the vault**. It downloads a backup first, then moves every
   hidden thing, and everyone's session notes, out of the shared records.
   **Do this before handing out the party key**: until then, hidden material
   is still mixed in with what the party can read.
8. **Test the lock.** **Security → Test the lock** tries to read the campaign
   as a stranger with no key, and checks what this device can and can't do.
   Every line should come back green.
9. **Give out the party key** privately (a direct message rather than a public
   channel). Each player opens the link, chooses their name and enters it.

The Security card on the Hearth shows where things stand at any time:
whether the campaign is locked, whether this device holds the DM key, and
whether the secrets have been moved.

> If signing in fails with **unauthorized-domain**, add your
> `yourusername.github.io` address under Firebase console → **Authentication →
> Settings → Authorized domains**.

## Looking after it

| You want to… | Do this |
|---|---|
| See which devices are signed in | Hearth → Security → **Who's signed in** (DM only) |
| Let in someone's new phone | They open the link and pick their name; tap **Let it in** on the banner, on any device signed in as them or on the DM's |
| Turn away a device you don't recognise | **Refuse** on that banner |
| Sign out a lost device | **Who's signed in** → **Remove**. If someone else may have it, change the party key too |
| Free a name so it can be claimed afresh | **Who's signed in** → *free a name* |
| Change the party key | Make new rules with the new party key and the same DM key, and publish. Every device asks for the new key next time it opens |
| Change the DM key | Make new rules with the new DM key, and publish. The DM's devices ask for it at the door, or the next time **✦ DM's eyes** is pressed |
| Stop this device holding the DM key | The desk → **Forget the DM key here** |
| Sign this device out | Hearth → Security → **Sign this device out** |

**Lost the DM key?** Nothing is lost: make new rules with a new DM key and
publish them. Only someone with the Firebase console can do that, which is
the point.

**Trouble on game night?** The rules maker can also show **open rules**
(anyone with the link can read and change everything). Publishing those gets
everyone straight back in, but while it's open nobody sees the DM's hidden
material, and anything hidden that's written meanwhile ends up mixed in with
the shared records again. Afterwards, publish the locked rules again and the
DM runs **Security → Sweep again** to tidy it away.

### When the database says no

If a save is refused, the page says so in a red box at the top instead of
quietly forgetting what you wrote.

| Message | What it means |
|---|---|
| The doors have swung shut | The rules have run out (test mode lasts 30 days). The screen itself can make new rules: see above |
| The party key has changed | The rules were republished with a new party key. Enter the new one |
| The doors are locked … Anonymous | Anonymous sign-in isn't switched on yet: step 1 above |
| The database turned that away | The rules refused that change. In a locked campaign it's usually something only the DM may do; in an open one, rules that have run out |
| Can't reach the database just now | You're offline. Changes made meanwhile send themselves when you reconnect |
| Used up its free allowance for today | Very unlikely for one party. Resets at midnight US Pacific time |
| Too big or oddly shaped | Usually a very large picture pasted in as a portrait or map |
| Can't reach Firebase | The page couldn't load Firebase itself: a blocked network or no connection. Reload |

### Checking an open campaign's rules

While a campaign is still open, **Check my Firestore rules** on the Hearth
pokes every collection with a real read and a real write (using a throwaway
document it deletes again) and tells you which are open, read-only or
blocked. Once the campaign is locked it's hidden, and **Test the lock** does
that job instead.

### What players can and can't see

Hidden entries, DM-only pins, quests and clocks, someone's private entry, a
whisper meant for one player, other people's session notes, questions to the
DM and unrevealed ||passages|| never reach another player's screen: not in
lists, counts, search, links, pickers, the web view, exports or the Hearth.

In a **locked** campaign that holds against someone digging, too: those things
are stored where a player's device isn't allowed to read them.

Every record is also tidied as it arrives, on every page: a field holding the
wrong kind of thing (a number where text belongs, a list that isn't one, a
picture address that isn't a picture) is straightened out before anything draws
it, and nothing anyone writes can turn into markup or a script link on someone
else's screen. So a garbled record from an old version, a slip in the Firebase
console or someone being clever can't break a page or reach anyone else's
browser. In an **open**
campaign it's a curtain rather than a vault: everything lives in one open
database, and someone determined, with the project ID and some know-how,
could read it directly.

### The API key

The `apiKey` in `config.js` isn't a password: it only tells Google which
project the pages belong to, and every web app that uses Firebase ships one in
the open. GitHub may flag it as a "secret" when you upload; that alert is safe
to dismiss as a false positive. What keeps the campaign safe is the rules
above. For good measure you can restrict the key to your site: Google Cloud
console → **APIs & Services → Credentials** → the Browser key → **Website
restrictions** → add `https://yourusername.github.io/*`.

# Backing up

Everything lives in one Firebase project. A bad click or a rules mistake
could take the lot. **The Hearth** has a backup section that pulls a copy
down, and says how long it's been since anyone did ("Last backup: 12 days
ago").

### Two kinds of copy

- **Download backup (.json)** — the exact contents of every collection this device can read, every document and every field. This is the one that can be restored. Keep these.
- **Readable copy (.md)** — the campaign written out as a document: sessions with their recaps and notes, the codex grouped by kind with tags and aliases, atlas pins, downtime, the quest board grouped by state, and the party roster. Not restorable, but pleasant to read and easy to print or paste anywhere. A player's copy has only their own notes.

Nothing is uploaded. The file is built in your browser and saved straight to
your device.

### What the JSON backup contains

It reads each collection whole, so it captures every document including ones
added after this was written, and every field on them — hidden entries, DM
notes, redaction states, private entries, whispers, session notes, the purse,
clocks, the saved web layout, the travel route, your prep notes.

**Take backups as the DM.** In a locked campaign, a player's device can't read
the DM's material or other players' personal things, so a player's backup
leaves those out and says so. The DM's is complete. Keys and sign-ins are
never in a backup, from anyone.

It also carries a **manifest**: the list of collections and a document count
for each. After it saves, the page prints the same breakdown so you can see at
a glance what went in:

```
Backed up 912 records across 44 collections.
polls 142 · meta 7 · history 38 · characters 5 · recurring 5 · codex 298 ·
atlas 80 · downtime 190 · quests 39 · templates 4 · prep 14 · feed 60 · …
```

Collections showing **0** are listed separately — harmless if you haven't used
that feature yet, worth a second look if you have.

The file is parsed back and re-counted before it downloads. If the record
count doesn't match, it refuses and tells you rather than handing you a broken
backup.

### Restoring

**Restore from a backup** takes a `.json` file and writes every record back.
It asks you to confirm, showing how many records and when the backup was taken.
In a locked campaign only the DM can restore, and an older backup (from
before the secrets were moved) is tidied into the vault straight afterwards,
so restoring never puts hidden material back where players can read it.

Restoring is **additive, not a reset**. Records in the file overwrite what's
there now; anything created since the backup that isn't in the file is left
untouched. So it recovers deleted things and reverts changed ones, but won't
wipe recent work.

If the file contains a collection this version doesn't recognise — say you're
restoring a newer backup into an older copy of the app — it says which, and
asks before continuing with the rest.

> **Take a fresh backup before restoring an old one.** If the old file has a
> stale version of something you've since improved, restoring reverts it — and
> without a current backup there's no way back.

### How often

Realistically: after any session where you added a lot, and before touching
Firestore rules or anything in the Firebase console. It takes about three
seconds. Keep a few dated files rather than overwriting one.

# Putting it on GitHub

If you're setting this up fresh, or adding the newer pages to a repo you
already have:

### Files to upload

<a name="files-to-upload"></a>
Everything goes in the **same folder**, at the top level of the repo:

```
index.html             the Session Log
dashboard.html         The Hearth
codex.html             The Codex
map.html               The Atlas
quests.html            The Board
downtime.html          Downtime
config.js              your settings (the one file you edit)
fn-core.js             shared by every page: start-up, sign-in, the desk
fn-theme.css           shared look: scenes, cards, the door
fn-icons.svg           the drawn icons
fn-lore.js             the Codex's starter lore
four-nations-map.svg   the Atlas's drawn map
manifest.webmanifest   lets phones add it to the home screen
icon.svg, icon-192.png, icon-512.png    the app icon
README.md, DM-GUIDE.md optional, but keep them with the rest
```

### Adding to an existing repo

1. Go to your repo → **Add file → Upload files**
2. Drag in everything from the list above (`config.js` only the first time, or whenever you change it). GitHub will overwrite the ones already there and add the new ones. **When updating to a newer version, don't re-upload a blank `config.js` over your filled-in one.**
3. Scroll down and click **Commit changes** — this is the step that actually saves it. Uploading without committing does nothing.
4. Give Pages a minute, then hard-refresh (Ctrl/Cmd + Shift + R).

### Then, before anyone uses it

- `config.js` needs your `firebaseConfig` and `ROSTER` — see [What you actually edit](#what-you-actually-edit). Until it's filled in, every page shows a notice instead of working.
- Lock it down: [Locking it down](#locking-it-down). At the very least before test mode's 30 days run out.
- Take a backup from The Hearth once it's live.

### Checking it worked

Open `dashboard.html`, and:

- No red warning banner → Firebase is connected
- Locked: you met the door once, and **Security** on the Hearth says *Locked*
- The page selector top-left lists all six pages
- The footer says **Live** rather than a connection error
- Try adding something on The Board; if it saves and appears, your rules are right

# Before you play — a checklist

- [ ] `config.js` filled in (`firebaseConfig` and `ROSTER`), uploaded next to the pages with every other file, and committed to GitHub
- [ ] Anonymous sign-in switched on in Firebase Authentication
- [ ] Locked rules made on the Hearth and published in Firestore → Rules
- [ ] The DM came in first, with both keys, and pressed **Move the DM's secrets into the vault**
- [ ] **Test the lock** all green
- [ ] Party key handed out privately; everyone's been through the door once
- [ ] Firebase API key restricted to your GitHub Pages domain (optional, see [The API key](#the-api-key))
- [ ] One backup downloaded from The Hearth, as the DM, **after** locking
- [ ] `dashboard.html` shared in Discord as the main link

Optional:

- [ ] Google Calendar sync configured, with the DM added as a test user *and* given write access to the shared calendar
- [ ] Phones: the app added to everyone's home screen
- [ ] A map imported, if you'd rather not use the drawn one
- [ ] Everyone has grabbed the calendar file for the next session, so reminders don't depend on anyone leaving a tab open

### Which version am I running?

Every page prints a **build stamp** in its footer, like
`build 2026-12-11 · mended 3`. The Hearth's Security card shows it too. If a page looks wrong, check that first —
GitHub Pages caches hard, and a stale file explains most oddities. Hard-refresh
with Ctrl/Cmd + Shift + R.

# Scale — how far this stretches

Checked against a three-year campaign: 600 codex entries, 250 map pins, 120
quests, 400 downtime actions, 150 sessions.

- **The connection web** compares every bubble against every other, sixty times a second. Past **160 entries** it shows the most-connected ones and says how many it left out — filter by nation to reach the rest. Without that cap it starts stuttering around 500.
- **Search and loose ends** are single linear passes; both stay instant at these numbers.
- **What's-new marks** read the latest 30 lines of the feed once per page visit: a few thousand reads a day for a busy party, well inside the free allowance.
- **Quick search** reads the codex, atlas, board and downtime once when you first open it on a page, then reuses that for a couple of minutes.
- **Firestore's free tier** allows 50,000 reads a day. Six people opening three pages each lands near 15,000 at full campaign size; everyone opening every page reaches about 28,000. The Board deliberately fetches the codex and atlas on demand rather than holding listeners open, which saves several hundred reads per visit on its own.
- **Document ceilings** (1 MB each) are nowhere near: a day of votes with reasons is a few KB, a session's notes a few tens of KB, and an imported map is squeezed under 800 KB before it's ever stored.

# Costs

Firebase's free Spark tier covers 50,000 reads and 20,000 writes per day — a
party scheduler won't come close. Anonymous sign-in is free too. GitHub Pages
is free for public repos. You won't be charged unless you manually upgrade.

# Data structure

For anyone poking around Firestore directly. In a **locked** campaign the
collections fall into four groups, and the rules decide who may read each.

**The party's** (anyone signed in with the party key):

| Collection | Doc ID | Contents |
|---|---|---|
| `polls` | `2026-09-14` | `slots.{slotId}.{playerName}` = `"yes"`/`"no"`, plus `slots.{slotId}.reasons.{playerName}` |
| `history` | `2026-09-14` | Permanent quest log entry: `date`, `slots[]`, `setBy`, and `recap` {`text`, `by`, `at`}. (Open campaigns also keep `notes.{playerName}` here.) |
| `characters` | `Ren` | `charName`, `className`, `level` |
| `recurring` | `Ren` | `slots.{weekday 0-6}.{slotId}` = `"yes"`/`"no"` |
| `templates` | player name | `list[]` — each `{kind, title, detail}` |
| `codex` | auto-id | `name`, `kind`, `nation`, `disp`, `aliases[]`, `tags[]`, `shown[]`, `portrait`, `gist`, `detail` (unrevealed passages blanked), `rumour`, `when`, `seq`, `links[]`, `rels{}`, `notes.{player}`, `by`, `at`. Starter lore uses ids `lore-…` and carries `starter` |
| `atlas` | auto-id | `x`, `y` (percent of map), `label`, `entry` (codex id), `nation`, `spot`, `note`, `by`, `at` |
| `quests` | auto-id | `title`, `state`, `giver`, `reward`, `deadline`, `gist`, `detail`, `steps[]` (`{t}`; older ones may carry `done`), `ticks.{step words}` (each tick kept on its own, so two people ticking at once never clash), `links[]`, `pins[]` |
| `downtime` | auto-id | `by`, `kind`, `title`, `detail`, `period`, `status`, `outcome`, `goal` and `progress` (long projects), `whisperShared` (and the shared word, once shared), `codexEntry`, `at` |
| `clocks` | auto-id | `name`, `size`, `filled`, `nation`, `at` |
| `feed` | auto-id | `kind`, `text`, `link`, `by`, `at` — "Since you were last here" |
| `purse` | `coins` | `gold`, `silver`, `copper` (each changed by adding, never by rewriting), `log[]` — the newest thirty lines, each `{t, k}` (older ones plain text) |
| `purse` | `item_…` | `name`, `who`, `at` |
| `meta` | `official` | The confirmed session: `date`, `slots[]`, `setBy`, `googleEventId` (only the DM may change it) |
| `meta` | `notice` | The party-wide banner — `text`, `by`, `at` (DM only) |
| `meta` | `security` | `vault: true` once the DM has moved the secrets (DM only) |
| `meta` | `lastBackup` | `at`, `by` |
| `meta` | `partyVotes` | `list.{id}` — `q`, `opts[]`, `by`, `at`, `open`, `closedAt`, `ballots.{name}` (the index of their choice) |
| `meta` | `webLayout`, `atlasRoute`, `atlasMap` | The kept web arrangement, the party's path (`stops[]`, `here`), the shared map image |

**The DM's** (only a device holding the DM key):

| Collection | Doc ID | Contents |
|---|---|---|
| `codex_dm`, `atlas_dm`, `quests_dm`, `downtime_dm`, `clocks_dm` | same id as the shared record | The DM's half of that record: `dmNote`, `flagged`, the full `detail`, and links to hidden things. A wholly hidden record lives here alone, with `secret: true` |
| `meta_dm` | `lastReveal` | What **Put it back** undoes |
| `prep` | session date | `notes`, `by`, `at` — the DM's private agenda |

**Each player's own** (that player, and the DM):

| Collection | Doc ID | Contents |
|---|---|---|
| `players/{name}/private` | codex id | A codex entry kept to themselves |
| `players/{name}/whispers` | downtime id | Word meant for that player (written by the DM only) |
| `players/{name}/notes` | session date | `text`, `at` — their session notes |
| `players/{name}/asks` | auto-id | `q`, `at`, and the DM's answer `a`, `aAt` |

**The door** (never in a backup):

| Collection | Doc ID | Contents |
|---|---|---|
| `members` | device id | `name`, `key`, `at`, `device` — one per signed-in device; readable only by that device and the DM |
| `names` | player name | `uids[]` — which devices hold that name |
| `dmkeys` | device id | The DM key, on the DM's own devices; readable only by that device |
| `players/{name}/requests` | device id | A new device asking to be let in as that name |

In an **open** campaign none of this splitting happens: each record keeps all
its fields (`secret`, `dmNote`, `private`, `whisper` and so on) in the shared
collection, and the page decides what to show.
