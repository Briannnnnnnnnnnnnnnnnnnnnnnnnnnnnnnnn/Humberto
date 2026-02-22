# Google Calendar Sync Events

Syncs events from a Google Calendar with support for pagination, filtering, and incremental sync.

## Installation/Import

```typescript
import { request as syncGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_SYNC_EVENTS';
```

## Function Signature

```typescript
async function request(params: SyncEventsParams): Promise<SyncEventsData>
```

## Parameters

### `SyncEventsParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `calendar_id` | `string` | No | Google Calendar identifier. Default: `"primary"` |
| `event_types` | `string[]` | No | Filter events by types (e.g., `['default', 'focusTime', 'outOfOffice', 'workingLocation']`) |
| `max_results` | `number` | No | Maximum events per page (max 2500) |
| `pageToken` | `string` | No | Token for pagination from previous response's `nextPageToken` |
| `single_events` | `boolean` | No | If true, expands recurring events into individual instances |
| `sync_token` | `string` | No | Token for incremental sync to retrieve only changes |

## Return Value

Returns `SyncEventsData` containing:

- `event_data`: Normalized container with event list and pagination/sync tokens
  - `event_data`: Array of Google Calendar event objects
  - `nextPageToken`: Token for next page (if more results available)
  - `nextSyncToken`: Token for incremental sync (if no more pages)
- `accessRole`: User's access role for the calendar
- `defaultReminders`: Default reminders configuration
- `summary`: Calendar title
- `timeZone`: Calendar timezone
- `items`: Raw list of events
- Additional calendar metadata (etag, kind, updated, etc.)

## Usage Examples

### Basic Usage - Sync All Events

```typescript
import { request as syncGoogleCalendarEvents } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_SYNC_EVENTS';

async function syncMyCalendar() {
  try {
    const result = await syncGoogleCalendarEvents({
      calendar_id: 'primary'
    });
    
    console.log('Events:', result.event_data.event_data);
    console.log('Calendar timezone:', result.timeZone);
  } catch (error) {
    console.error('Failed to sync calendar:', error);
  }
}
```

### Pagination Example

```typescript
async function syncAllEventsWithPagination() {
  let pageToken: string | undefined;
  const allEvents = [];
  
  do {
    const result = await syncGoogleCalendarEvents({
      calendar_id: 'primary',
      max_results: 100,
      pageToken
    });
    
    allEvents.push(...(result.event_data.event_data || []));
    pageToken = result.event_data.nextPageToken;
  } while (pageToken);
  
  console.log(`Total events synced: ${allEvents.length}`);
  return allEvents;
}
```

### Incremental Sync Example

```typescript
async function incrementalSync(previousSyncToken?: string) {
  try {
    const result = await syncGoogleCalendarEvents({
      calendar_id: 'primary',
      sync_token: previousSyncToken
    });
    
    // Process changed events
    const changedEvents = result.event_data.event_data || [];
    console.log(`Changed events: ${changedEvents.length}`);
    
    // Store the new sync token for next incremental sync
    const newSyncToken = result.event_data.nextSyncToken;
    return { changedEvents, newSyncToken };
  } catch (error) {
    // 410 GONE error means sync token expired - need full sync
    console.error('Sync token expired, performing full sync');
    return syncAllEventsWithPagination();
  }
}
```

### Filter by Event Types

```typescript
async function syncFocusTimeEvents() {
  const result = await syncGoogleCalendarEvents({
    calendar_id: 'primary',
    event_types: ['focusTime', 'default'],
    single_events: true // Expand recurring events
  });
  
  return result.event_data.event_data;
}
```

### Sync Specific Calendar

```typescript
async function syncTeamCalendar() {
  const result = await syncGoogleCalendarEvents({
    calendar_id: 'team@example.com',
    max_results: 50
  });
  
  console.log('Team calendar:', result.summary);
  return result.event_data.event_data;
}
```

## Error Handling

The function may throw errors in the following cases:

- **Invalid MCP Response**: When the MCP server returns malformed response
- **JSON Parse Error**: When the response cannot be parsed as JSON
- **Tool Execution Failed**: When the Google Calendar API returns an error
- **No Data Returned**: When the tool succeeds but returns no data
- **Expired Sync Token**: When using an expired `sync_token` (HTTP 410 GONE) - requires full sync

```typescript
try {
  const result = await syncGoogleCalendarEvents({ calendar_id: 'primary' });
  // Process result
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('410') || error.message.includes('expired')) {
      // Sync token expired - perform full sync
      console.log('Performing full sync...');
    } else {
      console.error('Sync failed:', error.message);
    }
  }
}
```

## Notes

- Use `pageToken` for pagination when dealing with large result sets
- Use `sync_token` for efficient incremental syncs to retrieve only changes
- When `nextPageToken` is present, more results are available
- When `nextSyncToken` is present, all results have been retrieved
- A 410 GONE error indicates the sync token has expired and a full sync is required
- Set `single_events: true` to expand recurring events into individual instances
- The `calendar_id` defaults to `"primary"` (authenticated user's main calendar)