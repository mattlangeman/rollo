# Rollo

A personal contact management app for maintaining relationships with people you want to stay in touch with weekly, monthly, quarterly, or annually.

## Tech Stack

- **Frontend**: SvelteKit
- **Mobile**: Capacitor (Android first, iOS later)
- **Key integrations**: Device contacts, local notifications, calendar (future)

## Project Context

See `ROLLO-SPEC.md` for comprehensive product specification including:
- Contact states (Pool → Someday → Active)
- UI design (bubble cluster hero + contact list)
- Interaction patterns (tap, swipe, snooze, contact logging)
- Data model
- MVP scope

## Key Design Decisions

1. **Inverted import model**: All contacts start in "Pool" (invisible). Users deliberately promote contacts to Active or Someday. No overwhelming bulk import.

2. **Bubble cluster UI**: Hero section shows 5-8 faces as varying-sized bubbles. Larger = more urgent. Orange ring = overdue. This is the emotional "dashboard."

3. **Three contact states**:
   - Pool: Don't care (searchable, not shown)
   - Someday: Might care (no cadence, occasionally surfaced)
   - Active: Care (has cadence, reminders, appears in main UI)

4. **Contact logging**: Manual for MVP. Must be <2 seconds, no typing. Future: infer from device data.

5. **Clearing vs dismissing**: Only actual contact counts toward "clearing" the bubble cluster. Snooze/dismiss don't—they just hide temporarily.

## Code Style

- Svelte 5 with runes (`$state`, `$derived`, `$effect`)
- TypeScript
- Tailwind CSS
- Mobile-first responsive design

## File Structure (Suggested)

```
src/
  lib/
    components/     # Svelte components
    stores/         # State management
    types/          # TypeScript types
    utils/          # Helper functions
  routes/
    +page.svelte    # Home (bubble cluster + list)
    contacts/       # Contact detail, add, edit
    settings/       # App settings
```

## Current Status

- [x] Product spec complete
- [x] UI mockup (see rollo-mockup.html)
- [ ] Project scaffolding
- [ ] Core data model
- [ ] Bubble cluster component
- [ ] Contact list component
- [ ] Device contacts integration


# MCP

You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.
