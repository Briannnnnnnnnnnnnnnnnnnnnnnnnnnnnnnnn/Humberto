# Google Calendar Create Event - Usage Guide

## Overview

This module provides a TypeScript interface for creating events in Google Calendar through the MCP (Model Context Protocol). It supports various event types including default events, birthdays, focus time, out-of-office, and working location events.

## Installation

```typescript
import { request as createGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_CREATE_EVENT';
```

## Function Signature

```typescript
async function request(params: CreateEventParams): Promise<CreateEventData>
```

## Parameters

### Required Parameters

- **`start_datetime`** (string): Event start time in ISO 8601 format (YYYY-MM-DDTHH:MM:SS)
  - Example: `'2025-01-20T14:00:00'`
  - Natural language expressions are NOT supported

### Optional Parameters

- **`summary`** (string): Event title/summary
- **`description`** (string): Event description (can contain HTML)
- **`location`** (string): Geographic location as free-form text
- **`calendar_id`** (string): Target calendar (default: `'primary'`)
- **`event_duration_hour`** (number): Duration in hours (default: 0)
- **`event_duration_minutes`** (number): Duration in minutes 0-59 (default: 30)
- **`timezone`** (string): IANA timezone name (e.g., `'America/New_York'`)
- **`attendees`** (string[]): List of attendee email addresses
- **`create_meeting_room`** (boolean): Create Google Meet link (default: true)
- **`eventType`** (string): Event type - `'default'`, `'birthday'`, `'focusTime'`, `'outOfOffice'`, `'workingLocation'`
- **`transparency`** (string): `'opaque'` (busy) or `'transparent'` (available)
- **`visibility`** (string): `'default'`, `'public'`, `'private'`, or `'confidential'`
- **`recurrence`** (string[]): RRULE lines for recurring events
- **`guests_can_modify`** (boolean): Allow guests to modify event
- **`guestsCanInviteOthers`** (boolean): Allow guests to invite others
- **`guestsCanSeeOtherGuests`** (boolean): Allow guests to see other attendees
- **`send_updates`** (boolean): Send updates to attendees (default: true)
- **`extended_properties`** (object): Custom metadata with `private` and/or `shared` keys

### Event-Type Specific Properties

- **`birthdayProperties`**: For birthday events
- **`focusTimeProperties`**: For focus time events (requires Google Workspace Enterprise)
- **`outOfOfficeProperties`**: For out-of-office events (requires Google Workspace)
- **`workingLocationProperties`**: For working location events (requires Google Workspace Enterprise)

## Return Value

Returns a `Promise<CreateEventData>` containing:

- **`response_data`**: Complete Google Calendar event object with fields like:
  - `id`: Event identifier
  - `htmlLink`: Link to event in Google Calendar
  - `summary`: Event title
  - `start`/`end`: Event date/time information
  - `attendees`: List of attendees with response status
  - `conferenceData`: Google Meet information (if created)
  - `recurrence`: Recurrence rules (if recurring)
  - And many more fields...

- **`composio_execution_message`**: Optional informational message (e.g., fallback behavior)

## Usage Examples

### Example 1: Simple Event

```typescript
import { request as createGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_CREATE_EVENT';

const event = await createGoogleCalendarEvent({
  start_datetime: '2025-01-20T14:00:00',
  summary: 'Team Standup',
  event_duration_minutes: 30,
  timezone: 'America/New_York'
});

console.log('Event created:', event.response_data.htmlLink);
```

### Example 2: Meeting with Attendees and Google Meet

```typescript
const meeting = await createGoogleCalendarEvent({
  start_datetime: '2025-01-22T10:00:00',
  summary: 'Project Planning Session',
  description: 'Quarterly planning for Q1 2025',
  event_duration_hour: 2,
  timezone: 'America/Los_Angeles',
  attendees: [
    'alice@example.com',
    'bob@example.com',
    'charlie@example.com'
  ],
  create_meeting_room: true,
  location: 'Conference Room A',
  guestsCanModify: false,
  guestsCanInviteOthers: true,
  send_updates: true
});

console.log('Meeting link:', meeting.response_data.htmlLink);
console.log('Meet link:', meeting.response_data.conferenceData);
```

### Example 3: Recurring Weekly Event

```typescript
const recurringEvent = await createGoogleCalendarEvent({
  start_datetime: '2025-01-20T09:00:00',
  summary: 'Weekly Team Sync',
  event_duration_hour: 1,
  timezone: 'America/New_York',
  recurrence: [
    'RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20251231T235959Z'
  ],
  attendees: ['team@example.com']
});
```

### Example 4: Out-of-Office Event

```typescript
const oooEvent = await createGoogleCalendarEvent({
  start_datetime: '2025-02-10T00:00:00',
  summary: 'Vacation',
  event_duration_hour: 120, // 5 days
  timezone: 'America/New_York',
  eventType: 'outOfOffice',
  outOfOfficeProperties: {
    autoDeclineMode: 'declineOnlyNewConflictingInvitations',
    declineMessage: 'I am out of office. Please contact my manager for urgent matters.'
  }
});
```

### Example 5: Working Location Event

```typescript
const workingLocation = await createGoogleCalendarEvent({
  start_datetime: '2025-01-21T09:00:00',
  event_duration_hour: 8,
  timezone: 'America/New_York',
  eventType: 'workingLocation',
  transparency: 'transparent',
  visibility: 'public',
  workingLocationProperties: {
    type: 'homeOffice',
    homeOffice: {}
  }
});
```

## Error Handling

The function throws errors in the following cases:

1. **Missing required parameter**: `start_datetime` is required
2. **Invalid MCP response**: Response format doesn't match expected structure
3. **JSON parsing error**: Response content is not valid JSON
4. **Tool execution failure**: The underlying MCP tool reports an error
5. **No data returned**: Tool succeeds but returns no data

### Error Handling Example

```typescript
try {
  const event = await createGoogleCalendarEvent({
    start_datetime: '2025-01-20T14:00:00',
    summary: 'Important Meeting'
  });
  console.log('Success:', event.response_data.id);
} catch (error) {
  if (error instanceof Error) {
    console.error('Failed to create event:', error.message);
  }
}
```

## Important Notes

1. **Email Addresses Only**: The `attendees` field only accepts email addresses, not plain names
2. **Duration Limits**: `event_duration_minutes` must be 0-59; use `event_duration_hour` for longer durations
3. **Google Meet Fallback**: Personal Gmail accounts may not support Meet link creation; the tool gracefully falls back
4. **Workspace Features**: Some event types (`focusTime`, `outOfOffice`, `workingLocation`) require Google Workspace subscriptions
5. **Recurring Events**: Must include timezone information in start/end times
6. **ISO 8601 Format**: Natural language date expressions are not supported; use exact ISO format

## Additional Resources

- Google Calendar API Documentation: https://developers.google.com/calendar/api
- RFC 5545 (iCalendar): https://tools.ietf.org/html/rfc5545
- IANA Time Zone Database: https://www.iana.org/time-zones