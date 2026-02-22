# NOTION_UPDATE_PAGE - Update Notion Page

Updates a Notion page with new properties, archive status, icon, or cover image.

## Installation/Import

```typescript
import { request as updateNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_PAGE';
```

## Function Signature

```typescript
async function request(params: UpdatePageParams): Promise<UpdatePageData>
```

## Parameters

### `UpdatePageParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page_id` | `string` | ✅ Yes | Identifier for the Notion page to update (UUID format) |
| `properties` | `Record<string, any>` | ❌ No* | Dictionary mapping property names to property value objects |
| `archived` | `boolean \| null` | ❌ No* | Set to `true` to archive (trash) the page, `false` to restore |
| `icon` | `Record<string, any> \| null` | ❌ No* | Page icon object (emoji or external) |
| `cover` | `Record<string, any> \| null` | ❌ No* | Page cover (external file only) |

**Note**: At least one of `properties`, `archived`, `icon`, or `cover` is required.

### Property Names and Values

**IMPORTANT**: 
- Property names are **workspace-specific** and **case-sensitive**
- Use `NOTION_FETCH_ROW` or `NOTION_FETCH_DATABASE` to discover exact property names
- Values must be wrapped in property type objects (never plain values)
- For relation properties, IDs must be valid UUIDs

## Return Value

Returns `UpdatePageData` containing:

- `id`: Unique identifier for the page
- `object`: Always "page"
- `url`: The URL of the Notion page
- `properties`: The page's updated properties
- `archived`: Whether the page is archived
- `in_trash`: Whether the page is in Trash
- `created_time`: Creation timestamp
- `last_edited_time`: Last edit timestamp
- `created_by`: User who created the page
- `last_edited_by`: User who last edited the page
- `parent`: Information about the parent
- `icon`: Page icon (if any)
- `cover`: Page cover (if any)
- `public_url`: Public URL if published to web
- `composio_execution_message`: Message about automatic transformations

## Usage Examples

### Example 1: Update Page Title and Status

```typescript
import { request as updateNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_UPDATE_PAGE';

const result = await updateNotionPage({
  page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  properties: {
    'Name': {
      title: [
        {
          text: {
            content: 'Updated Project Title'
          }
        }
      ]
    },
    'Status': {
      select: {
        name: 'Done'
      }
    }
  }
});

console.log('Page updated:', result.url);
```

### Example 2: Update Multiple Properties

```typescript
const result = await updateNotionPage({
  page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  properties: {
    'Status': {
      status: {
        name: 'In Progress'
      }
    },
    'Tags': {
      multi_select: [
        { name: 'Important' },
        { name: 'Urgent' }
      ]
    },
    'Due Date': {
      date: {
        start: '2024-01-15'
      }
    },
    'Price': {
      number: 25.5
    },
    'Done': {
      checkbox: true
    }
  }
});
```

### Example 3: Archive a Page

```typescript
const result = await updateNotionPage({
  page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  archived: true
});

console.log('Page archived:', result.archived); // true
```

### Example 4: Update Page Icon and Cover

```typescript
const result = await updateNotionPage({
  page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  icon: {
    type: 'emoji',
    emoji: '🎉'
  },
  cover: {
    type: 'external',
    external: {
      url: 'https://example.com/cover.png'
    }
  }
});
```

### Example 5: Update Rich Text Property

```typescript
const result = await updateNotionPage({
  page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
  properties: {
    'Description': {
      rich_text: [
        {
          text: {
            content: 'This is the updated description text'
          }
        }
      ]
    }
  }
});
```

## Error Handling

The function may throw errors in the following cases:

- **Missing required parameter**: `page_id` is required
- **No update fields**: At least one of `properties`, `archived`, `icon`, or `cover` must be provided
- **Invalid MCP response**: Response format is malformed
- **JSON parsing error**: Response cannot be parsed
- **Tool execution failure**: The Notion API returned an error
- **Invalid property names**: Property names don't exist in the workspace
- **Invalid property values**: Values don't match expected format or valid options

### Error Handling Example

```typescript
try {
  const result = await updateNotionPage({
    page_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
    properties: {
      'Status': {
        select: {
          name: 'Done'
        }
      }
    }
  });
  console.log('Success:', result);
} catch (error) {
  if (error instanceof Error) {
    console.error('Failed to update page:', error.message);
  }
}
```

## Important Notes

1. **Property Discovery**: Always use `NOTION_FETCH_ROW` or `NOTION_FETCH_DATABASE` first to discover exact property names and valid options in your workspace

2. **Property Value Format**: Values must be wrapped in property type objects:
   - ✅ Correct: `{ 'Status': { select: { name: 'Done' } } }`
   - ❌ Wrong: `{ 'Status': 'Done' }`

3. **Long Text Handling**: Text content over 2000 characters is automatically split into multiple blocks

4. **Control Characters**: ASCII control characters (0x00-0x1F except tab/newline) are automatically stripped

5. **Relation Properties**: Relation IDs must be valid UUIDs in format `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

6. **Archive Behavior**: Archiving an already-archived page is handled gracefully and returns the current state without error