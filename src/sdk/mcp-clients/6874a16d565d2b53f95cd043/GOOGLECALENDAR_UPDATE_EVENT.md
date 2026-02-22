# Google Calendar Update Event - Usage Guide

## Overview

This module provides functionality to update existing Google Calendar events with new details including title, time, attendees, event type, and more.

## Installation/Import

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';
```

## Function Signature

```typescript
async function request(params: UpdateEventParams): Promise<UpdateEventData>
```

## Parameters

### Required Parameters

- **`event_id`** (string): The unique identifier of the event to update. You must retrieve this ID first using `GOOGLECALENDAR_FIND_EVENT` or `GOOGLECALENDAR_EVENTS_LIST`.
- **`start_datetime`** (string): Event start time in ISO 8601 format (e.g., `'2025-01-20T14:00:00'`). Natural language is NOT supported.

### Optional Parameters

- **`summary`** (string): Event title/summary
- **`description`** (string): Event description (can contain HTML)
- **`location`** (string): Geographic location as free-form text
- **`event_duration_hour`** (number): Duration in hours (0+, supports multi-day events)
- **`event_duration_minutes`** (number): Duration in minutes (0-59 only)
- **`attendees`** (string[]): Array of attendee email addresses (e.g., `['user@example.com']`)
- **`calendar_id`** (string): Calendar identifier (default: `'primary'`)
- **`timezone`** (string): IANA timezone name (e.g., `'America/New_York'`)
- **`eventType`** (string): Event type - `'default'`, `'birthday'`, `'focusTime'`, `'outOfOffice'`, `'workingLocation'`
- **`transparency`** (string): `'opaque'` (busy) or `'transparent'` (available)
- **`visibility`** (string): `'default'`, `'public'`, `'private'`, or `'confidential'`
- **`recurrence`** (string[]): RRULE/EXRULE/RDATE/EXDATE lines for recurring events
- **`create_meeting_room`** (boolean): Whether to create Google Meet link (default: `true`)
- **`send_updates`** (boolean): Whether to send update notifications to attendees (default: `true`)
- **`guests_can_modify`** (boolean): Allow guests to modify event (default: `false`)
- **`guestsCanInviteOthers`** (boolean): Allow guests to invite others
- **`guestsCanSeeOtherGuests`** (boolean): Allow guests to see attendee list
- **`extended_properties`** (object): Custom metadata with `private` and/or `shared` key-value pairs
- **`focusTimeProperties`** (object): Properties for focus time events (requires Google Workspace Enterprise)
- **`outOfOfficeProperties`** (object): Properties for out-of-office events (requires Google Workspace)
- **`workingLocationProperties`** (object): Properties for working location events (requires Google Workspace Enterprise)
- **`birthdayProperties`** (object): Properties for birthday events

## Return Value

Returns a `Promise<UpdateEventData>` containing:

- **`response_data`**: The complete updated Google Calendar event resource with all fields including:
  - `id`: Event identifier
  - `summary`: Event title
  - `description`: Event description
  - `start` / `end`: Event date/time information
  - `attendees`: List of attendees with response status
  - `conferenceData`: Google Meet/conference information
  - `htmlLink`: Link to view event in Google Calendar
  - `created` / `updated`: Timestamps
  - `eventType`: Type of event
  - And many more fields...

## Usage Examples

### Example 1: Update Event Title and Time

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';

async function updateMeetingTime() {
  try {
    const result = await updateGoogleCalendarEvent({
      event_id: 'abc123def456ghi789',
      start_datetime: '2025-01-25T15:00:00',
      summary: 'Updated Team Sync',
      event_duration_hour: 1,
      event_duration_minutes: 0,
      timezone: 'America/New_York'
    });
    
    console.log('Event updated:', result.response_data.htmlLink);
    console.log('New start time:', result.response_data.start.dateTime);
  } catch (error) {
    console.error('Failed to update event:', error);
  }
}
```

### Example 2: Add Attendees to Existing Event

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';

async function addAttendees() {
  try {
    const result = await updateGoogleCalendarEvent({
      event_id: 'xyz789abc123',
      start_datetime: '2025-01-26T10:00:00',
      attendees: [
        'john.doe@example.com',
        'jane.smith@example.com',
        'bob.johnson@example.com'
      ],
      send_updates: true // Send email notifications to new attendees
    });
    
    console.log('Attendees added:', result.response_data.attendees?.length);
  } catch (error) {
    console.error('Failed to add attendees:', error);
  }
}
```

### Example 3: Update Recurring Event

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';

async function updateRecurringEvent() {
  try {
    const result = await updateGoogleCalendarEvent({
      event_id: 'recurring123',
      start_datetime: '2025-01-27T09:00:00',
      summary: 'Weekly Team Standup',
      event_duration_minutes: 30,
      recurrence: [
        'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20251231T235959Z'
      ],
      timezone: 'America/Los_Angeles'
    });
    
    console.log('Recurring event updated');
    console.log('Recurrence rules:', result.response_data.recurrence);
  } catch (error) {
    console.error('Failed to update recurring event:', error);
  }
}
```

### Example 4: Update Out-of-Office Event

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';

async function updateOOOEvent() {
  try {
    const result = await updateGoogleCalendarEvent({
      event_id: 'ooo456',
      start_datetime: '2025-02-01T00:00:00',
      summary: 'Vacation - Hawaii',
      event_duration_hour: 120, // 5 days
      eventType: 'outOfOffice',
      outOfOfficeProperties: {
        autoDeclineMode: 'declineOnlyNewConflictingInvitations',
        declineMessage: 'I am out of office on vacation. Will respond when I return.'
      },
      timezone: 'America/New_York'
    });
    
    console.log('Out-of-office event updated');
  } catch (error) {
    console.error('Failed to update OOO event:', error);
  }
}
```

### Example 5: Remove Recurrence (Make Event Non-Recurring)

```typescript
import { request as updateGoogleCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_UPDATE_EVENT';

async function removeRecurrence() {
  try {
    const result = await updateGoogleCalendarEvent({
      event_id: 'recurring789',
      start_datetime: '2025-01-28T14:00:00',
      recurrence: [] // Empty array removes recurrence
    });
    
    console.log('Event is now non-recurring');
  } catch (error) {
    console.error('Failed to remove recurrence:', error);
  }
}
```

## Error Handling

The function throws errors in the following cases:

1. **Missing Required Parameters**: If `event_id` or `start_datetime` is not provided
2. **Invalid MCP Response**: If the response format is incorrect
3. **JSON Parse Error**: If the response cannot be parsed
4. **Tool Execution Failure**: If the Google Calendar API returns an error
5. **No Data Returned**: If the response is successful but contains no data

### Error Handling Example

```typescript
try {
  const result = await updateGoogleCalendarEvent({
    event_id: 'event123',
    start_datetime: '2025-01-30T10:00:00',
    summary: 'Updated Meeting'
  });
  console.log('Success:', result.response_data.id);
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('Missing required parameter')) {
      console.error('Validation error:', error.message);
    } else if (error.message.includes('Failed to parse')) {
      console.error('Response parsing error:', error.message);
    } else {
      console.error('Update failed:', error.message);
    }
  }
}
```

## Important Notes

1. **Event ID Required**: You cannot update events by title or date. Always retrieve the `event_id` first using search tools.
2. **ISO 8601 Format**: Use exact datetime format (e.g., `'2025-01-20T14:00:00'`). Natural language is not supported.
3. **Email Addresses Only**: The `attendees` parameter only accepts email addresses, not plain names.
4. **Duration Limits**: `event_duration_minutes` must be 0-59. Use `event_duration_hour` for 60+ minutes.
5. **Event Type Restrictions**: Some event types require Google Workspace Enterprise (e.g., `workingLocation`, `focusTime`).
6. **Workspace Features**: Out-of-office and focus time features require paid Google Workspace subscriptions.
7. **Meet Link Creation**: Personal Gmail accounts may not support Google Meet link creation (graceful fallback).
8. **Recurrence Rules**: For recurring events, both start and end must include timezone information.

## Related Tools

- `GOOGLECALENDAR_FIND_EVENT`: Search for events to get event_id
- `GOOGLECALENDAR_EVENTS_LIST`: List events to get event_id
- `GOOGLECALENDAR_CREATE_EVENT`: Create new events
- `GOOGLECALENDAR_DELETE_EVENT`: Delete events