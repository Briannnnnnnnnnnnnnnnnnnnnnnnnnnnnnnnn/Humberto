# Notion Query Database - Usage Guide

## Overview

This module provides a TypeScript interface to query Notion databases and retrieve pages with their properties. It supports pagination, sorting, and cursor-based navigation for large result sets.

## Installation & Import

```typescript
import { request as queryNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_QUERY_DATABASE';
```

## Function Signature

```typescript
async function request(params: QueryDatabaseParams): Promise<QueryDatabaseData>
```

## Parameters

### `QueryDatabaseParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `database_id` | `string` | ✅ Yes | The UUID of the Notion database to query (32-character hex string). **Must be a database ID, not a page ID.** |
| `page_size` | `number` | ❌ No | Number of items to return per request (1-100, default: 100) |
| `sorts` | `Sort[]` | ❌ No | Array of sort rules to order results |
| `start_cursor` | `string` | ❌ No | Pagination cursor from previous response |

### `Sort` Object

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `property_name` | `string` | ✅ Yes | Database property name or timestamp field ('created_time', 'last_edited_time') |
| `ascending` | `boolean` | ✅ Yes | Sort direction: `true` for ascending, `false` for descending |

## Return Value

### `QueryDatabaseData`

The function returns a promise that resolves to an object containing:

- `object`: Always `"list"` for paginated responses
- `results`: Array of `PageObject` items matching the query
- `next_cursor`: Pagination cursor for next page (null if no more results)
- `has_more`: Boolean indicating if more results are available
- `type`: Type of items in results (typically `"page_or_database"`)
- `request_id`: Unique identifier for tracking the API request

### `PageObject` Structure

Each page object includes:
- `id`: Unique page identifier (UUID)
- `object`: Always `"page"`
- `created_time`: ISO 8601 timestamp of creation
- `last_edited_time`: ISO 8601 timestamp of last edit
- `properties`: Object containing all database property values
- `parent`: Reference to parent container (database, page, workspace, etc.)
- `url`: Notion URL of the page
- `icon`: Page icon (emoji or file)
- `cover`: Page cover image
- `archived`: Whether page is archived
- `in_trash`: Whether page is in trash

## Usage Examples

### Basic Query

```typescript
import { request as queryNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_QUERY_DATABASE';

// Query a database with default settings
const result = await queryNotionDatabase({
  database_id: '260beeb0-57b4-80df-acc9-c3620f730dee'
});

console.log(`Found ${result.results?.length} pages`);
console.log(`Has more results: ${result.has_more}`);
```

### Query with Sorting

```typescript
// Query with sorting by creation date (newest first)
const result = await queryNotionDatabase({
  database_id: '260beeb0-57b4-80df-acc9-c3620f730dee',
  page_size: 25,
  sorts: [
    { property_name: 'created_time', ascending: false }
  ]
});

// Query with multiple sort criteria
const sortedResult = await queryNotionDatabase({
  database_id: '1bc5287fa43f80d1bfc8f0b428eedb89',
  sorts: [
    { property_name: 'Priority', ascending: true },
    { property_name: 'Due Date', ascending: true }
  ]
});
```

### Pagination

```typescript
// First page
const firstPage = await queryNotionDatabase({
  database_id: '260beeb0-57b4-80df-acc9-c3620f730dee',
  page_size: 50
});

// Check if there are more results
if (firstPage.has_more && firstPage.next_cursor) {
  // Fetch next page using cursor
  const secondPage = await queryNotionDatabase({
    database_id: '260beeb0-57b4-80df-acc9-c3620f730dee',
    page_size: 50,
    start_cursor: firstPage.next_cursor
  });
}
```

### Processing Results

```typescript
const result = await queryNotionDatabase({
  database_id: '260beeb0-57b4-80df-acc9-c3620f730dee'
});

// Iterate through pages
result.results?.forEach(page => {
  console.log(`Page ID: ${page.id}`);
  console.log(`Page URL: ${page.url}`);
  console.log(`Created: ${page.created_time}`);
  console.log(`Properties:`, page.properties);
});
```

## Error Handling

The function throws errors in the following cases:

1. **Missing Required Parameter**: If `database_id` is not provided
2. **Invalid Database ID**: If `database_id` format is invalid (less than 32 characters)
3. **Invalid Page Size**: If `page_size` is outside the range 1-100
4. **Wrong ID Type**: If a page ID is provided instead of a database ID
5. **MCP Response Error**: If the MCP tool execution fails
6. **JSON Parse Error**: If the response cannot be parsed

### Error Handling Example

```typescript
try {
  const result = await queryNotionDatabase({
    database_id: '260beeb0-57b4-80df-acc9-c3620f730dee',
    page_size: 50
  });
  
  // Process results
  console.log(result.results);
} catch (error) {
  if (error instanceof Error) {
    console.error('Query failed:', error.message);
    
    // Handle specific error cases
    if (error.message.includes('page, not a database')) {
      console.error('You provided a page ID instead of a database ID');
    }
  }
}
```

## Important Notes

### Database ID vs Page ID

- **Database ID**: Required for this function. A database is a collection/table in Notion.
- **Page ID**: Cannot be used here. Pages are individual items/rows within databases.
- To find database IDs, use `NOTION_SEARCH_NOTION_PAGE` with `filter_value='database'`

### Pagination Best Practices

- Default `page_size` is 100 (maximum allowed)
- Always check `has_more` to determine if additional pages exist
- Use `next_cursor` from the response to fetch subsequent pages
- Store cursors if you need to resume pagination later

### Sort Property Names

- Property names are **case-sensitive** and must match exactly
- Timestamp fields (`created_time`, `last_edited_time`) are case-insensitive
- Multiple sorts are applied in the order specified in the array

### Rate Limiting

- Notion API has rate limits (typically 3 requests per second)
- Implement appropriate delays between requests when paginating
- Handle rate limit errors gracefully in production code

## TypeScript Types

All TypeScript interfaces are exported and can be imported:

```typescript
import type {
  QueryDatabaseParams,
  QueryDatabaseData,
  PageObject,
  Sort
} from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_QUERY_DATABASE';
```