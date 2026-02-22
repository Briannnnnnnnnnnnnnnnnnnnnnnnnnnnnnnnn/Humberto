# Notion Update Row Database - Cheatsheet

## Overview

This module provides functionality to update a row (page) in a Notion database. You can modify property values, change the icon or cover image, or archive (delete) the row.

## Installation/Import

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';
```

## Function Signature

```typescript
async function request(params: UpdateNotionRowParams): Promise<UpdatedNotionRowData>
```

## Parameters

### `UpdateNotionRowParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `row_id` | `string` | ✅ Yes | The page UUID of the database row to update (32-character UUID with hyphens) |
| `properties` | `PropertyValue[]` | No | List of properties to update with name, type, and value |
| `icon` | `string` | No | Single emoji character to use as the page icon (e.g., '😻', '🤔') |
| `cover` | `string` | No | URL of an external image to use as the page cover |
| `delete_row` | `boolean` | No | If true, archives (deletes) the row from active view |

### `PropertyValue` Object

Each property in the `properties` array requires:

| Field | Type | Description |
|-------|------|-------------|
| `name` | `string` | Exact property name as shown in Notion (case-sensitive) |
| `type` | `string` | Property type: `title`, `rich_text`, `number`, `select`, `multi_select`, `date`, `people`, `relation`, `checkbox`, `url`, `email`, `phone_number`, `files` |
| `value` | `string` | Value formatted according to the property type |

### Property Value Formats

- **title, rich_text**: Plain text (max 2000 characters) - `"Hello World"`
- **number**: Numeric value - `"23.4"`
- **select**: Single option name (no commas) - `"India"`
- **multi_select**: Comma-separated values - `"India,USA"`
- **date**: ISO 8601 format - `"2021-05-11"` or `"2021-05-11/2021-05-15"` for ranges
- **people**: Comma-separated Notion USER UUIDs - `"12345678-1234-1234-1234-123456789abc"`
- **relation**: Comma-separated Notion PAGE UUIDs - `"12345678-1234-1234-1234-123456789abc"`
- **checkbox**: `"True"` or `"False"`
- **url**: Valid URL string
- **files**: Comma-separated HTTPS URLs - `"https://example.com/file.pdf"`

## Return Value

Returns `UpdatedNotionRowData` containing:

- `object`: Always "page"
- `id`: Unique page identifier (UUID)
- `properties`: Updated property values (key-value pairs)
- `icon`: Page icon object
- `cover`: Page cover object
- `archived`: Whether the page is archived
- `url`: URL of the Notion page
- `created_time`, `last_edited_time`: Timestamps
- `parent`: Parent database information
- And more metadata fields

## Usage Examples

### Example 1: Update Multiple Properties

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';

async function updateTaskStatus() {
  try {
    const result = await updateNotionRow({
      row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      properties: [
        { name: 'Status', type: 'select', value: 'In Progress' },
        { name: 'Priority', type: 'number', value: '5' },
        { name: 'Notes', type: 'rich_text', value: 'Updated task notes' }
      ]
    });
    
    console.log('Updated page:', result.id);
    console.log('Page URL:', result.url);
  } catch (error) {
    console.error('Failed to update row:', error);
  }
}
```

### Example 2: Update Icon and Cover

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';

async function updatePageAppearance() {
  try {
    const result = await updateNotionRow({
      row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      icon: '🚀',
      cover: 'https://images.unsplash.com/photo-1234567890'
    });
    
    console.log('Updated page appearance:', result.id);
  } catch (error) {
    console.error('Failed to update appearance:', error);
  }
}
```

### Example 3: Archive (Delete) a Row

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';

async function archiveRow() {
  try {
    const result = await updateNotionRow({
      row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      delete_row: true
    });
    
    console.log('Row archived:', result.archived); // true
  } catch (error) {
    console.error('Failed to archive row:', error);
  }
}
```

### Example 4: Update Date Range and Multi-Select

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';

async function updateDateAndTags() {
  try {
    const result = await updateNotionRow({
      row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      properties: [
        { 
          name: 'Project Timeline', 
          type: 'date', 
          value: '2024-01-01/2024-12-31' 
        },
        { 
          name: 'Tags', 
          type: 'multi_select', 
          value: 'Important,Urgent,Review' 
        }
      ]
    });
    
    console.log('Updated date and tags:', result.id);
  } catch (error) {
    console.error('Failed to update:', error);
  }
}
```

## Error Handling

The function throws errors in the following cases:

1. **Missing Required Parameter**: If `row_id` is not provided
2. **Invalid MCP Response**: If the response format is incorrect
3. **JSON Parse Error**: If the response cannot be parsed
4. **Tool Execution Failed**: If the Notion API returns an error
5. **No Data Returned**: If the tool succeeds but returns no data

### Common Error Scenarios

- **Invalid row_id**: Ensure the UUID is correct and the page exists
- **Property name mismatch**: Property names are case-sensitive and must match exactly
- **Wrong property type**: Using 'status' instead of 'select' for dropdown properties
- **Invalid value format**: Ensure values match the expected format for each property type
- **Concurrent updates**: May cause 409 Conflict errors - implement retry logic if needed
- **Read-only properties**: Attempting to update formula, rollup, or system properties (automatically skipped)

### Error Handling Example

```typescript
import { request as updateNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_ROW_DATABASE';

async function safeUpdateRow() {
  try {
    const result = await updateNotionRow({
      row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      properties: [
        { name: 'Status', type: 'select', value: 'Done' }
      ]
    });
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Missing required parameter')) {
        return { success: false, error: 'Row ID is required' };
      }
      if (error.message.includes('Failed to parse')) {
        return { success: false, error: 'Invalid response from Notion' };
      }
      return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown error occurred' };
  }
}
```

## Important Notes

1. **Row ID vs Database ID**: The `row_id` is a PAGE UUID, not a database ID. Each row in a Notion database is actually a page.
2. **Property Names**: Must match exactly (case-sensitive) as they appear in Notion.
3. **Select vs Status**: Use `'select'` type for dropdown properties, even if named "Status". The `'status'` type is a special Notion property type that most databases don't have.
4. **Read-Only Properties**: Properties like `created_time`, `formula`, `rollup` are automatically skipped if included.
5. **Text Limits**: Title and rich_text properties have a 2000 character limit.
6. **File URLs**: Only HTTPS URLs are supported for file properties.
7. **UUIDs for Relations**: Use page UUIDs (not titles) for relation properties and user UUIDs (not names) for people properties.

## Finding UUIDs

- **Page UUID**: Found in the page URL or via 'Copy link' in Notion
- **User UUIDs**: Use the `NOTION_LIST_USERS` action
- **Related Page UUIDs**: Use the `NOTION_QUERY_DATABASE` action

## Related Actions

- `NOTION_QUERY_DATABASE`: Query database to find page UUIDs
- `NOTION_LIST_USERS`: Get user UUIDs for people properties
- `NOTION_UPDATE_SCHEMA_DATABASE`: Update database structure/schema (not individual rows)