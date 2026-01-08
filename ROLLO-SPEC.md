# Rollo - Product Specification

## Overview

Rollo is a personal contact management app focused on helping users maintain relationships with people they want to stay in touch with on a weekly, monthly, quarterly, or annual basis. Unlike traditional CRMs or contact apps, Rollo is designed for *relationship maintenance* rather than sales pipelines or comprehensive contact storage.

**Core insight**: Daily or almost daily contacts are self-maintaining—you already know what's happening in their lives. The app's value is in preventing *relationship drift* with people you genuinely care about but don't have natural forcing functions to stay connected with.

---

## Contact States

Contacts exist in one of three states:

### 1. Pool (Archive)
- **Default state** for all device contacts
- Not shown in main UI
- Searchable/browsable when adding people to other states
- No guilt about "ignoring" these contacts
- Think of it as a reservoir you fish from, not an archive of discarded relationships

### 2. Someday
- "Would be nice to reconnect, but no commitment"
- No cadence or reminders
- Occasionally surfaced (user-configurable: never, weekly, bi-weekly, monthly)
- Browse intentionally when in the mood for outreach
- Contacts can be promoted to Active or demoted back to Pool

### 3. Active
- "I want to stay in touch—remind me"
- Has a cadence (weekly, monthly, quarterly, yearly)
- Appears in main UI
- Can have pending actions (follow up, send thank you, etc.)
- Can have tags for context (where you met, topics to discuss)

---

## Data Model

```typescript
Contact {
  id: string
  name: string
  photo?: string  // URL or base64 data URL for device contacts
  state: 'pool' | 'someday' | 'active'

  // Active state properties
  cadence?: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  lastContacted?: Date
  nextDue?: Date  // computed from cadence + lastContacted

  // Temporary states
  snoozedUntil?: Date
  pendingAction?: 'follow-up' | 'thank-you' | 'reach-out'

  // Skip tracking (resets on actual contact)
  skipCount: number  // consecutive dismissals/snoozes since last contact

  // Metadata
  tags?: string[]  // IDs referencing Tag objects
  notes?: string

  // Relationship details
  partner?: {
    name: string
    birthdate?: string  // ISO date string
  }
  kids?: Kid[]

  // Source tracking
  source: 'device' | 'manual'
  deviceContactId?: string  // for linking back to device contact

  // Contact history
  history: ContactLog[]
}

Kid {
  id: string
  name: string
  ageMode: 'age' | 'birthdate' | 'birthyear'
  age?: number
  birthdate?: string  // ISO date string
  birthyear?: number
}

ContactLog {
  id: string
  date: string  // ISO date string
  method?: 'call' | 'text' | 'email' | 'in-person' | 'video' | 'other'
  note?: string
}

Tag {
  id: string
  name: string
  color: 'amber' | 'blue' | 'green' | 'purple' | 'rose' | 'orange' | 'teal' | 'slate'
}
```

---
## Top Header
- Always showing on all screen
- Rollo logo/name of the left
- Search and Add Contact icons on the right
### Search
- Pulls up modal for quick search/acess to all contacts (active, someday, pool)
### Add Contact
- Pulls up modal for adding a new contact to Rollo
- Can searches over contacts from phone Contacts app to add from there
- Create new contact button at the bottom


## Main UI: Home Screen

### Bubble Cluster (Hero Section)
- Takes ~40% of screen height
- Shows 8 contacts that need attention (from active state)
- Shows one "Someday" contact (if interspersed someday bubbles is on)
- **Urgency indicator**: Orange pulsing ring on overdue contacts
- **Positioning**: Organic, non-grid layout—bubbles loosely packed together

**Population algorithm**
- Total of 8 shown at one time
- Shows one "Someday" contact (if interspersed someday bubbles is on)
- 5 or 6 most urgent (overdue or due soon) from active state 
- 2 semi-random from due-soon pool (adds variety, prevents pure "debt collection" feel)

**Interactions**:
- **Tap** → Opens contact detail view
    - Quickly add a note
    - Quickly mark as contacted with contact method
- **Swipe/drag away** → Dismisses 
    - For those from active lists
      - auto-snooze for 1/2 of cadence (does NOT count as contacted)
      - Keep track of dismissals.
    - For those from someday list
      - Move to "back of list" - less likely to surface again
      - Keep track of dismissal
- **Refresh button** → Load new set from the pool


**Clearing bubbles**:
- Dismissing or snoozing a contact clears the bubble (leaves a gap), but does not count towards contacted
- An *actual contact* clears the bubble and counts towards contacted
- Dismissed/snoozed bubbles are NOT replaced—gaps remain until user taps Refresh
- Once all originally shown bubbles are "cleared", you are shown a message
   - Need to work on ideal wording. But generally:
       - "You contacted X people" Or "You did not contact anyone yet"
       - "Load more" and "I'm done for now"

**Dismissals and snoozing**:
- If a contact is dismissed or snoozed 3 times without being contacted, prompt: "You've skipped reaching out to [Name] a few times. Still want reminders, or move them to Someday for now?" with options to Keep Active or Move to Someday.


### Contact List (Below Bubbles)
- Scrollable list of Active contacts
- Sorted by next due date (most urgent first)
- Each row shows:
  - Profile photo with status dot (green = on track, amber = due soon, red = overdue)
  - Name
  - Last contacted time + cadence
- Tap to open contact detail

### Tab Bar
- Home (current view)
- People (browse all contacts by state, search across all contacts)
- Settings

---

## Contact Detail View

Opened by tapping a bubble or contact list item. Full-screen view with back navigation.

### Sections

**Header**
- Profile photo (large, editable)
- Name (editable)
- State badge (Active/Someday/Pool)
- Last contacted date

**Quick Actions**
- "I reached out" button with method selection (call, text, email, in-person, video, other)
- "Remind me in..." snooze button with presets (Tomorrow, 3 days, 1 week, Custom date)

**Cadence** (Active contacts only)
- Current cadence display with edit option
- Options: Weekly, Monthly, Quarterly, Yearly

**Tags**
- Display assigned tags with color coding
- Add/remove tags via modal
- Create new tags inline

**Relationship Info**
- Partner: name and birthdate
- Kids: name with age/birthdate/birthyear (flexible input)
- Add/edit/remove via inline forms

**Notes**
- Free-form text area for personal notes

**Contact History**
- Chronological list of contact logs
- Each entry shows: date, method (icon), optional note
- Add notes to past entries

**Actions Menu**
- Move to Pool/Someday/Active (context-dependent)
- Permanently Delete (Pool contacts only, with confirmation)

---

## People View

Browse and filter all contacts across states.

### Components
- **Search bar**: Filter by name
- **State filter**: Segmented control (Active | Someday | Pool) with counts
- **Tag filter**: Horizontal scrollable pills, multi-select with AND logic
- **Contact list**: Alphabetically sorted, shows photo, name, tags, status indicators

### Empty States
- Context-specific messaging based on active filter

---

## Global Search

Accessible from header search icon. Opens full-height modal.

### Behavior
- **Default view**: Shows recent contacts (Active + Someday, sorted by last contacted)
- **With query**: Searches by name across all states
- **Results display**: Photo, name, state badge, tags (up to 3)
- **Result priority**: Active → Someday → Pool, then alphabetical

### Actions
- Tap result → Navigate to contact detail
- Close → Return to previous view

---

## Interaction Patterns

### Logging Contact (Manual for MVP)
The moment of logging should be frictionless—2 seconds max, no typing required.

**Options**:
1. From contact detail: prominent "I reached out" button with optional method (call, text, email, in-person, video, other)
2. Quick actions on dismiss: drag toward "contacted" vs "just dismissing" targets
3. From notification: "Done" action right in the notification

**Future**: Infer from calendar/messages/email automatically

### Snooze vs Dismiss vs Contact
- **Snooze**: "I see you, not today" - removes from bubble cluster for X days, does NOT reset cadence timer
- **Dismiss**: "Not right now" - essentially a "quick long snooze"
- **Contact**: "I did it" - resets cadence timer, counts toward contacted and congratulations message

### Adding Contacts
- Onboarding is instant (empty main view)
- Add from device contacts via search/browse
- Each addition is intentional—no bulk import overwhelm
- Can add directly to Active (with cadence) or Someday

---

## Someday Surfacing
User-configurable setting:
  - Two configs:
    - Interspersed bubbles: toggle - off by default
    - Review reminder frequency
      - Never
      - Every 2 weeks
      - Monthly
      - X Months

When surfaced, shows a few Someday contacts with option to:
- Reach out now (promotes to Active or logs contact)
- Keep in Someday
- Move to Pool (don't care anymore)

---

## Visual Design Direction

### Color Palette
- Warm amber/orange for urgency and accents
- Stone/neutral grays for text and backgrounds
- Green for "on track" status
- Soft, personal feel—not corporate CRM aesthetic

### Typography
- Serif for app title (warmth, personality)
- Clean sans-serif for body text (Inter or similar)

### Overall Tone
- Personal, not transactional
- Warm, not cold
- Encouraging, not guilt-inducing
- "Taking care of people" not "managing contacts"

---

## Technical Stack

- **Framework**: SvelteKit
- **Mobile wrapper**: Capacitor
- **Target platforms**: Android first, iOS later
- **Key Capacitor plugins needed**:
  - Contacts (device contacts access) - community plugin, evaluate carefully
  - Local Notifications (reminders) - official plugin
  - Calendar (optional, for inferring meetings) - community plugin

---

## MVP Scope

### Implemented ✓
- Three contact states (Pool, Someday, Active)
- Bubble cluster UI with sizing and urgency indicators
- Tap bubble → Contact detail view
- Manual contact logging with method selection
- Cadence setting per contact (weekly, monthly, quarterly, yearly)
- Snooze functionality ("Remind me in..." with presets + custom date)
- Tags system with colors and filtering
- Notes per contact
- Partner and kids info (name, birthdate/age)
- People view with state filters (Active, Someday, Pool)
- Global search across all contacts
- Permanent delete from Pool
- URL-based routing with browser history support

### Not Yet Implemented
- Swipe/drag gestures on bubbles (dismiss, quick contact)
- Notifications/reminders
- Skip tracking prompts (after 3 consecutive dismissals)
- Clearing bubbles congratulations flow ("You contacted X people")
- Someday surfacing settings and reminders
- Refresh button on bubble cluster

### Future
- Calendar integration
- Communication history inference (auto-detect contact from calls/messages)
- Upcoming events reminders (birthdays, anniversaries)
- "New people" outreach tracking

---

## Open Questions

1. Animation style—playful or subtle?
2. How prominent should the "congrats" moment be when clearing all bubbles?
3. Swipe gesture implementation details for bubble cluster
4. Device contacts permission UX flow

---

## Reference Files

- `rollo-mockup.html` - Interactive mockup of main screen with bubble cluster
