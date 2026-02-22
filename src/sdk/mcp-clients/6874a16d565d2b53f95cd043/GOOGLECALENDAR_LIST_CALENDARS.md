# Google Calendar - List Calendars

Lists calendars from Google Calendar with optional filtering and pagination support.

## Installation/Import

```typescript
import { request as listCalendars } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS';
```

## Function Signature

```typescript
async function request(params: ListCalendarsParams): Promise<ListCalendarsData>
```

## Parameters

### `ListCalendarsParams`

All parameters are optional:

| Parameter | Type | Description | Default |
|-----------|------|-------------|---------|
| `max_results` | `number` | Maximum number of calendars to return per page (max 250) | 10 |
| `min_access_role` | `string` | Minimum access role filter: 'freeBusyReader', 'owner', 'reader', 'writer' | - |
| `page_token` | `string` | Token for pagination from previous response | - |
| `show_deleted` | `boolean` | Include deleted calendars in results | false |
| `show_hidden` | `boolean` | Include calendars not typically shown in UI | false |
| `sync_token` | `string` | Sync token to get only changed entries (ignores showDeleted, showHidden, pageToken) | - |

## Return Value

### `ListCalendarsData`

```typescript
{
  calendars: CalendarEntry[]  // Array of calendar objects with details
}
```

Each calendar entry is an object containing calendar details (id, summary, description, timeZone, etc.).

## Usage Examples

### Basic Usage - List All Calendars

```typescript
import { request as listCalendars } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS';

async function getMyCalendars() {
  try {
    const result = await listCalendars({});
    console.log(`Found ${result.calendars.length} calendars`);
    result.calendars.forEach(calendar => {
      console.log(`- ${calendar.summary}`);
    });
  } catch (error) {
    console.error('Failed to list calendars:', error);
  }
}
```

### Advanced Usage - Filtered List with Pagination

```typescript
import { request as listCalendars } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS';

async function getOwnedCalendars() {
  try {
    const result = await listCalendars({
      max_results: 50,
      min_access_role: 'owner',
      show_hidden: true
    });
    
    console.log(`Found ${result.calendars.length} calendars you own`);
    return result.calendars;
  } catch (error) {
    console.error('Failed to list calendars:', error);
    throw error;
  }
}
```

### Pagination Example

```typescript
import { request as listCalendars } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS';

async function getAllCalendars() {
  const allCalendars = [];
  let pageToken: string | undefined;
  
  do {
    const result = await listCalendars({
      max_results: 100,
      page_token: pageToken
    });
    
    allCalendars.push(...result.calendars);
    
    // Check if there's a nextPageToken in the response
    // Note: You may need to check the actual calendar entry structure
    pageToken = undefined; // Set from response if available
  } while (pageToken);
  
  return allCalendars;
}
```

## Error Handling

The function may throw errors in the following cases:

- **Invalid MCP Response**: If the MCP server returns a malformed response
- **JSON Parse Error**: If the response cannot be parsed as JSON
- **Tool Execution Failure**: If the Google Calendar API returns an error (authentication issues, API limits, etc.)
- **No Data Returned**: If the tool reports success but returns no data

### Error Handling Example

```typescript
import { request as listCalendars } from '@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS';

async function safeListCalendars() {
  try {
    const result = await listCalendars({ max_results: 25 });
    return result.calendars;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Invalid MCP response')) {
        console.error('Communication error with MCP server');
      } else if (error.message.includes('parse')) {
        console.error('Response parsing error');
      } else {
        console.error('Calendar listing failed:', error.message);
      }
    }
    return [];
  }
}
```

## Notes

- All parameters are optional, allowing flexible filtering
- The `sync_token` parameter, when provided, overrides `show_deleted`, `show_hidden`, and `page_token`
- Maximum value for `max_results` is 250
- Valid values for `min_access_role` are: 'freeBusyReader', 'owner', 'reader', 'writer'
- Calendar entries contain various properties depending on the calendar configuration (id, summary, description, timeZone, colorId, etc.)