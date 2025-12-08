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

## Data Model (Conceptual)

```
Contact {
  id
  name
  photo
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
  tags?: string[]  // e.g., "university", "work", "NYC"
  notes?: string

  // Source tracking
  source: 'device' | 'manual'
  deviceContactId?: string

  // Contact history
  contactHistory: ContactLog[]
}

ContactLog {
  id
  date: Date
  method?: 'call' | 'text' | 'email' | 'in-person' | 'video' | 'other'
  note?: string
}
```

---

## Main UI: Home Screen

### Bubble Cluster (Hero Section)
- Takes ~40% of screen height
- Shows 5-6 contacts that need attention (from active state)
- Shows one "Someday" contact (if interspersed someday bubbles is on)
- **Bubble sizing**: Larger bubbles = more urgent (days overdue relative to cadence)
- **Urgency indicator**: Orange pulsing ring on overdue contacts
- **Positioning**: Organic, non-grid layout—bubbles loosely packed together

**Population algorithm**:
- ~70% most urgent (overdue or due soon)
- ~30% semi-random from due-soon pool (adds variety, prevents pure "debt collection" feel)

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
- **Long press** → Context menu (snooze 3 days, snooze 1 week, does NOT count as contacted)
    - Keep track of snoozes.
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

### Must Have
- Three contact states (Pool, Someday, Active)
- Bubble cluster UI with tap to view
- Manual contact logging
- Cadence setting per contact
- Basic notifications/reminders
- Device contacts import (to Pool)

### Nice to Have (Post-MVP)
- Swipe gestures on bubbles
- Snooze functionality
- Tags and filtering
- Someday surfacing
- Calendar integration
- Communication history inference

### Future
- Notes per contact
- Upcoming events (birthdays, etc.)
- "New people" outreach tracking (qualitatively different UX)

---

## Open Questions

1. Animation style—playful or subtle?
2. How prominent should the "congrats" moment be?

---

## Reference Files

- `rollo-mockup.html` - Interactive mockup of main screen with bubble cluster
