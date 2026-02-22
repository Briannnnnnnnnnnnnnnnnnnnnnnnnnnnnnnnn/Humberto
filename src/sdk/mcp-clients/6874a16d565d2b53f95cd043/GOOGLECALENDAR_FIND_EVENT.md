# Google Calendar Find Event - Cheatsheet

## Overview

This module provides a function to find and retrieve events from Google Calendar based on various search and filter criteria. It supports time-based filtering, text search, pagination, and can expand recurring events into individual instances.

## Installation/Import

```typescript
import { request as findGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT';
```

## Function Signature

```typescript
async function request(params: FindEventParams): Promise<FindEventData>
```

## Parameters

### `FindEventParams`

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `calendar_id` | `string` | No | `"primary"` | Calendar identifier. Use 'primary' for the user's primary calendar, an email address, or a calendar ID |
| `event_types` | `string[]` | No | `["birthday", "default", "focusTime", "outOfOffice", "workingLocation"]` | Event types to include in results |
| `max_results` | `number` | No | `10` | Maximum number of events per page (1-2500) |
| `order_by` | `string \| null` | No | `null` | Order events by 'startTime' or 'updated' |
| `page_token` | `string \| null` | No | `null` | Token for fetching the next page of results |
| `query` | `string \| null` | No | `null` | Free-text search terms to find events |
| `show_deleted` | `boolean \| null` | No | `null` | Include cancelled events |
| `single_events` | `boolean` | No | `true` | Expand recurring events into individual instances |
| `timeMax` | `string \| null` | No | `null` | Upper bound (exclusive) for event start time |
| `timeMin` | `string \| null` | No | `null` | Lower bound (exclusive) for event end time |
| `updated_min` | `string \| null` | No | `null` | Lower bound for event's last modification time |

## Return Value

### `FindEventData`

The function returns a `FindEventData` object containing:

- `event_data`: Main wrapper containing:
  - `event_data`: Array of `GoogleCalendarEvent` objects
  - `nextPageToken`: Token for pagination (if more results exist)
  - `nextSyncToken`: Token for incremental synchronization
  - `note`: Optional informational note
- `accessRole`: User's access role for the calendar
- `defaultReminders`: Default reminders for the calendar
- `summary`: Calendar title
- `timeZone`: Calendar time zone
- `updated`: Last modification time of the calendar
- Additional metadata fields

### `GoogleCalendarEvent`

Each event object contains comprehensive information including:
- `id`, `summary`, `description`: Basic event details
- `start`, `end`: Event timing information
- `attendees`: List of event attendees
- `organizer`, `creator`: Event organizer and creator details
- `location`: Event location
- `status`: Event status (confirmed, tentative, cancelled)
- `eventType`: Type of event (default, birthday, focusTime, etc.)
- `recurrence`: Recurrence rules for recurring events
- `reminders`: Reminder settings
- And many more fields for comprehensive event data

## Usage Examples

### Example 1: Find Upcoming Events

```typescript
import { request as findGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT';

async function getUpcomingEvents() {
  try {
    const result = await findGoogleCalendarEvents({
      calendar_id: 'primary',
      timeMin: '2024-01-01T00:00:00Z',
      timeMax: '2024-12-31T23:59:59Z',
      max_results: 10,
      order_by: 'startTime',
      single_events: true
    });

    console.log(`Found ${result.event_data.event_data.length} events`);
    result.event_data.event_data.forEach(event => {
      console.log(`- ${event.summary} at ${event.start?.dateTime || event.start?.date}`);
    });
  } catch (error) {
    console.error('Failed to fetch events:', error);
  }
}
```

### Example 2: Search for Specific Events

```typescript
import { request as findGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT';

async function searchEvents(searchTerm: string) {
  try {
    const result = await findGoogleCalendarEvents({
      calendar_id: 'primary',
      query: searchTerm,
      max_results: 20,
      single_events: true
    });

    return result.event_data.event_data;
  } catch (error) {
    console.error('Search failed:', error);
    throw error;
  }
}

// Usage
const meetings = await searchEvents('Project Alpha Review');
```

### Example 3: Paginated Results

```typescript
import { request as findGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT';

async function getAllEvents() {
  const allEvents = [];
  let pageToken: string | null = null;

  do {
    const result = await findGoogleCalendarEvents({
      calendar_id: 'primary',
      max_results: 100,
      page_token: pageToken,
      single_events: true,
      order_by: 'startTime',
      timeMin: '2024-01-01T00:00:00Z'
    });

    allEvents.push(...result.event_data.event_data);
    pageToken = result.event_data.nextPageToken || null;
  } while (pageToken);

  return allEvents;
}
```

### Example 4: Filter by Event Type

```typescript
import { request as findGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT';

async function getOutOfOfficeEvents() {
  try {
    const result = await findGoogleCalendarEvents({
      calendar_id: 'primary',
      event_types: ['outOfOffice'],
      timeMin: '2024-01-01T00:00:00Z',
      timeMax: '2024-12-31T23:59:59Z',
      single_events: true
    });

    return result.event_data.event_data;
  } catch (error) {
    console.error('Failed to fetch out-of-office events:', error);
    throw error;
  }
}
```

## Error Handling

The function may throw errors in the following scenarios:

1. **Invalid MCP Response**: If the MCP tool returns an invalid response format
   ```typescript
   Error: 'Invalid MCP response format: missing content[0].text'
   ```

2. **JSON Parse Error**: If the response cannot be parsed as JSON
   ```typescript
   Error: 'Failed to parse MCP response JSON: [error details]'
   ```

3. **Tool Execution Failure**: If the MCP tool execution fails
   ```typescript
   Error: 'MCP tool execution failed' or specific error message from the tool
   ```

4. **Missing Data**: If the tool returns success but no data
   ```typescript
   Error: 'MCP tool returned successful response but no data'
   ```

### Recommended Error Handling Pattern

```typescript
try {
  const result = await findGoogleCalendarEvents(params);
  // Process result
} catch (error) {
  if (error instanceof Error) {
    console.error('Error finding events:', error.message);
    // Handle specific error cases
    if (error.message.includes('Invalid MCP response')) {
      // Handle MCP response errors
    } else if (error.message.includes('parse')) {
      // Handle JSON parsing errors
    }
  }
  throw error; // Re-throw or handle appropriately
}
```

## Important Notes

1. **Time Formats**: Time parameters (`timeMin`, `timeMax`, `updated_min`) accept multiple formats:
   - RFC3339 timestamp: `'2024-12-06T13:00:00Z'`
   - Comma-separated: `'2024,12,06,13,00,00'`
   - Simple datetime: `'2024-12-06 13:00:00'`

2. **Ordering**: When using `order_by: 'startTime'`, you must set `single_events: true`

3. **Performance**: For large calendars with recurring events, specify both `timeMin` and `timeMax` to improve performance

4. **Pagination**: Use `nextPageToken` from the response to fetch subsequent pages of results

5. **Sync Token**: Use `nextSyncToken` for incremental synchronization to fetch only changed events

6. **Event Types**: Different event types have specific constraints (see parameter descriptions)

## Related Types

- `GoogleCalendarEvent`: Complete event object with all event details
- `EventDateTime`: Date/time information for event start/end
- `Attendee`: Attendee information including response status
- `Participant`: Creator/organizer information
- `Reminders`: Event reminder settings
- `Attachment`: File attachment information