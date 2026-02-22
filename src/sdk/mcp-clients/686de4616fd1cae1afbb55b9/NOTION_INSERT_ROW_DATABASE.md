# Notion Insert Row Database - Usage Guide

Insert a new row (page) into a Notion database with properties and content blocks.

## Installation

```typescript
import { request as insertNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_INSERT_ROW_DATABASE';
```

## Function Signature

```typescript
async function request(params: InsertRowDatabaseParams): Promise<InsertRowDatabaseData>
```

## Parameters

### `InsertRowDatabaseParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `database_id` | `string` | ✅ Yes | UUID of the Notion database (with or without hyphens) |
| `properties` | `NotionPropertyValue[]` | No | Array of property values for the new page |
| `child_blocks` | `NotionRichText[]` | No | Array of content blocks to add to the page body |
| `cover` | `string \| null` | No | URL of an external image for the page cover |
| `icon` | `string \| null` | No | Single emoji character for the page icon |

### Property Value Format

Each property in the `properties` array must include:

```typescript
{
  name: string;      // EXACT property name from your database (case-sensitive)
  type: string;      // Property type (must match database schema)
  value: string;     // Value formatted according to type
}
```

**Value Formatting by Type:**
- `title`, `rich_text`: Plain text (max 2000 chars)
- `number`: Number as string (e.g., `"23.4"`)
- `select`: Option name (e.g., `"High"`)
- `multi_select`: Comma-separated options (e.g., `"Work,Personal"`)
- `date`: ISO 8601 format (e.g., `"2024-06-01T12:00:00.000-04:00"`)
- `people`: Comma-separated user UUIDs
- `relation`: Comma-separated page UUIDs
- `checkbox`: `"True"` or `"False"`
- `url`: Valid URL string
- `email`: Valid email string
- `phone_number`: Phone number string

### Content Block Format

Each block in `child_blocks` can include:

```typescript
{
  block_property?: 'paragraph' | 'heading_1' | 'heading_2' | 'heading_3' | 
                   'callout' | 'to_do' | 'toggle' | 'quote' | 
                   'bulleted_list_item' | 'numbered_list_item' | 
                   'file' | 'image' | 'video' | 'divider';
  content?: string;           // Text content (supports markdown)
  link?: string;              // URL for links, images, videos, files
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  strikethrough?: boolean;
  underline?: boolean;
  color?: string;
}
```

**Markdown Support:** Content automatically parses `**bold**`, `*italic*`, `~~strikethrough~~`, `` `code` ``, and `[text](url)`.

## Return Value

Returns `InsertRowDatabaseData` containing the created page object with:
- `id`: Unique page identifier
- `url`: URL to the page in Notion
- `properties`: All property values
- `created_time`, `last_edited_time`: Timestamps
- `created_by`, `last_edited_by`: User objects
- `icon`, `cover`: Page icon and cover
- `parent`: Parent database reference

## Usage Examples

### Basic Example - Create Task

```typescript
import { request as insertNotionRow } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_INSERT_ROW_DATABASE';

const newTask = await insertNotionRow({
  database_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  properties: [
    { name: 'Task Name', type: 'title', value: 'Complete project documentation' },
    { name: 'Status', type: 'select', value: 'In Progress' },
    { name: 'Priority', type: 'select', value: 'High' },
    { name: 'Due Date', type: 'date', value: '2024-06-15T17:00:00.000-04:00' }
  ],
  icon: '📝'
});

console.log(`Created page: ${newTask.url}`);
```

### Advanced Example - With Content Blocks

```typescript
const detailedPage = await insertNotionRow({
  database_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  properties: [
    { name: 'Title', type: 'title', value: 'Meeting Notes - Q1 Planning' },
    { name: 'Date', type: 'date', value: '2024-03-15T10:00:00.000-04:00' },
    { name: 'Tags', type: 'multi_select', value: 'Planning,Strategy,Q1' },
    { name: 'Completed', type: 'checkbox', value: 'False' }
  ],
  child_blocks: [
    {
      block_property: 'heading_1',
      content: 'Meeting Agenda'
    },
    {
      block_property: 'bulleted_list_item',
      content: 'Review Q4 performance metrics'
    },
    {
      block_property: 'bulleted_list_item',
      content: 'Set Q1 objectives and key results'
    },
    {
      block_property: 'paragraph',
      content: 'Action items will be tracked in the **project board**.'
    }
  ],
  cover: 'https://example.com/meeting-cover.jpg',
  icon: '📊'
});
```

### Example - Multiple Property Types

```typescript
const complexEntry = await insertNotionRow({
  database_id: 'abc123def456',
  properties: [
    { name: 'Name', type: 'title', value: 'New Product Launch' },
    { name: 'Budget', type: 'number', value: '50000' },
    { name: 'Category', type: 'select', value: 'Marketing' },
    { name: 'Team Members', type: 'people', value: 'user-uuid-1,user-uuid-2' },
    { name: 'Website', type: 'url', value: 'https://product.example.com' },
    { name: 'Contact Email', type: 'email', value: 'launch@example.com' },
    { name: 'Launch Date', type: 'date', value: '2024-07-01T09:00:00.000Z' }
  ]
});
```

## Error Handling

```typescript
try {
  const result = await insertNotionRow({
    database_id: 'your-database-id',
    properties: [
      { name: 'Title', type: 'title', value: 'My Page' }
    ]
  });
  console.log('Success:', result.id);
} catch (error) {
  if (error instanceof Error) {
    console.error('Failed to create page:', error.message);
    // Common errors:
    // - "Missing required parameter: database_id"
    // - "X is not a property that exists" (wrong property name)
    // - "X is expected to be Y" (wrong property type)
    // - Database not shared with integration (404 error)
  }
}
```

## Important Notes

### Property Names
- **CRITICAL**: Property names are **case-sensitive** and must match **EXACTLY** as they appear in your Notion database
- Common mistake: Using generic names like "Name" or "Title" when your database uses different names
- Use `NOTION_FETCH_DATA` action to discover exact property names in your database

### Property Types
- The `type` you specify **MUST MATCH** the actual property type in your database schema
- If your database has a 'rich_text' property and you specify 'phone_number', the API will reject it
- Use `NOTION_FETCH_DATA` to verify property types

### Database Access
- The database **MUST** be shared with your Notion integration
- Without proper sharing, you'll receive a 404 error
- Share the database in Notion settings under "Connections"

### Content Blocks
- Notion API limits to 100 blocks per request
- If you provide more than 100 blocks, the function automatically handles chunking
- Check `composio_execution_message` in the response for chunking notifications

### Select/Multi-Select Options
- Options must already exist in the database schema
- You cannot create new options through this API
- Use exact option names (case-sensitive)

### Date Format
- Use ISO 8601 format: `YYYY-MM-DDTHH:mm:ss.sss±HH:mm`
- For date ranges: `start/end` separated by `/`
- Example: `"2024-06-01T12:00:00.000-04:00/2024-06-15T17:00:00.000-04:00"`

### People and Relations
- Use UUIDs, not names or titles
- For people: Use user UUIDs (find with `NOTION_LIST_USERS`)
- For relations: Use page UUIDs (find with `NOTION_QUERY_DATABASE`)
- Format: Comma-separated for multiple values

## Common Errors

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Missing required parameter: database_id" | No database_id provided | Include database_id in params |
| "X is not a property that exists" | Property name doesn't match database | Check exact property name with NOTION_FETCH_DATA |
| "X is expected to be Y" | Wrong property type specified | Use correct type from database schema |
| 404 error | Database not shared with integration | Share database in Notion settings |
| "Invalid MCP response format" | MCP communication error | Check MCP server connection |

## Related Actions

- `NOTION_FETCH_DATA`: List databases and their schemas
- `NOTION_QUERY_DATABASE`: Query existing pages in a database
- `NOTION_LIST_USERS`: Get user UUIDs for people properties
- `NOTION_UPDATE_PAGE`: Update an existing page

## API Reference

For detailed Notion API documentation, see:
- [Notion API - Create a page](https://developers.notion.com/reference/post-page)
- [Property value objects](https://developers.notion.com/reference/property-value-object)
- [Rich text objects](https://developers.notion.com/reference/rich-text)