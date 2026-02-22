# Google Calendar Delete Event

Delete events from Google Calendar, including standalone events, recurring event instances, or entire recurring event series.

## Installation/Import

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';
```

## Function Signature

```typescript
async function request(params: DeleteEventParams): Promise<DeleteEventData>
```

## Parameters

### `DeleteEventParams`

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `event_id` | `string` | Yes | - | Unique identifier of the event to delete. Use base event ID for standalone events or entire recurring series. Use instance ID format (`baseEventId_YYYYMMDDTHHMMSSZ`) for specific recurring instances. |
| `calendar_id` | `string` | No | `"primary"` | Calendar identifier (email address, specific ID, or 'primary' for authenticated user's main calendar). |

### Event ID Formats

- **Standalone event**: `'abc123def456'`
- **Recurring event instance**: `'abc123def456_20260522T093000Z'` (timestamp is instance's original start time in UTC)
- **All recurring occurrences**: Use base event ID without timestamp suffix

## Return Value

### `DeleteEventData`

```typescript
{
  response_data?: {
    status: 'success'
  }
}
```

Returns a confirmation object indicating successful deletion. The `response_data` field is optional and may not be present in all responses.

## Usage Examples

### Delete a Standalone Event

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';

async function deleteEvent() {
  try {
    const result = await deleteCalendarEvent({
      event_id: 'abc123def456'
    });
    console.log('Event deleted successfully:', result);
  } catch (error) {
    console.error('Failed to delete event:', error);
  }
}
```

### Delete a Specific Recurring Event Instance

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';

async function deleteRecurringInstance() {
  try {
    const result = await deleteCalendarEvent({
      calendar_id: 'user@example.com',
      event_id: 'abc123def456_20260522T093000Z'
    });
    console.log('Recurring instance deleted:', result);
  } catch (error) {
    console.error('Failed to delete instance:', error);
  }
}
```

### Delete All Occurrences of a Recurring Event

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';

async function deleteAllRecurrences() {
  try {
    // Use base event ID without timestamp to delete all occurrences
    const result = await deleteCalendarEvent({
      calendar_id: 'primary',
      event_id: 'abc123def456'
    });
    console.log('All recurring events deleted:', result);
  } catch (error) {
    console.error('Failed to delete recurring series:', error);
  }
}
```

### Delete from a Specific Calendar

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';

async function deleteFromSpecificCalendar() {
  try {
    const result = await deleteCalendarEvent({
      calendar_id: 'teamcalendar@group.calendar.google.com',
      event_id: 'xyz789abc123'
    });
    console.log('Event deleted from team calendar:', result);
  } catch (error) {
    console.error('Failed to delete event:', error);
  }
}
```

## Error Handling

The function may throw errors in the following scenarios:

- **Missing Required Parameter**: `event_id` is not provided
- **Invalid MCP Response**: Response format is malformed or missing expected data
- **JSON Parse Error**: Response content cannot be parsed as JSON
- **Tool Execution Failed**: The MCP tool reports unsuccessful execution
- **No Data Returned**: Tool succeeds but returns no data
- **Event Not Found**: The specified event ID does not exist
- **Permission Denied**: Insufficient permissions to delete the event
- **Calendar Not Found**: The specified calendar does not exist

### Error Handling Example

```typescript
import { request as deleteCalendarEvent } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_DELETE_EVENT';

async function safeDeleteEvent(eventId: string) {
  try {
    const result = await deleteCalendarEvent({ event_id: eventId });
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Missing required parameter')) {
        console.error('Event ID is required');
      } else if (error.message.includes('execution failed')) {
        console.error('Failed to delete event - check permissions and event ID');
      } else {
        console.error('Unexpected error:', error.message);
      }
    }
    return { success: false, error };
  }
}
```

## Notes

- The `calendar_id` parameter defaults to `'primary'` if not specified
- Instance IDs for recurring events can be obtained using the EVENTS_INSTANCES action
- Deleting a recurring event with the base ID removes all occurrences
- Successful deletion may return an empty data object or include a status confirmation
- The operation is irreversible - deleted events cannot be recovered through this API