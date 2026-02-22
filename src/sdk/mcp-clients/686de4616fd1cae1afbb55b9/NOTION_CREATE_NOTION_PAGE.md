# Notion Create Page - Cheatsheet

## Overview

This module provides a function to create new pages in Notion with customizable titles, icons, and cover images.

## Installation/Import

```typescript
import { request as createNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_NOTION_PAGE';
```

## Function Signature

```typescript
async function request(params: CreateNotionPageParams): Promise<CreateNotionPageData>
```

## Parameters

### `CreateNotionPageParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `parent_id` | `string` | ✅ Yes | UUID of the parent page/database (dashed or dashless format) or exact title of existing page |
| `title` | `string` | ✅ Yes | The title of the new page |
| `cover` | `string \| null` | ❌ No | URL of a publicly accessible cover image |
| `icon` | `string \| null` | ❌ No | Single emoji character to use as page icon |

### Important Notes on `parent_id`

- **Preferred format**: UUID in dashed format (e.g., `59833787-2cf9-4fdf-8782-e53db20768a5`)
- **Alternative format**: UUID in dashless format (e.g., `598337872cf94fdf8782e53db20768a5`)
- **Less reliable**: Exact title of existing page/database
- **Best practice**: Use `search_pages` or `list_databases` actions first to obtain valid parent IDs
- **Note**: Root-level pages cannot be created - you must specify a parent

## Return Value

Returns a `Promise<CreateNotionPageData>` containing:

- `id`: Unique identifier for the created page
- `url`: URL of the Notion page
- `title`: Page title
- `parent`: Information about the page's parent
- `properties`: Property values of the page
- `created_time`: ISO 8601 datetime when page was created
- `created_by`: User who created the page
- `last_edited_time`: ISO 8601 datetime when page was last edited
- `last_edited_by`: User who last edited the page
- `archived`: Whether the page is archived
- `in_trash`: Whether the page is in the trash
- `cover`: Cover image details (if set)
- `icon`: Icon details (if set)
- `public_url`: Public URL if page is published to web

## Usage Examples

### Basic Example - Create a Simple Page

```typescript
import { request as createNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_NOTION_PAGE';

async function createSimplePage() {
  try {
    const newPage = await createNotionPage({
      parent_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      title: 'My New Project Plan'
    });
    
    console.log('Page created:', newPage.url);
    console.log('Page ID:', newPage.id);
  } catch (error) {
    console.error('Failed to create page:', error);
  }
}
```

### Advanced Example - Create Page with Icon and Cover

```typescript
import { request as createNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_NOTION_PAGE';

async function createStyledPage() {
  try {
    const newPage = await createNotionPage({
      parent_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
      title: 'Q3 Marketing Strategy',
      icon: '📊',
      cover: 'https://images.unsplash.com/photo-1557804506-669a67965ba0'
    });
    
    console.log('Styled page created:', newPage.url);
    console.log('Page has icon:', newPage.icon?.emoji);
    console.log('Page has cover:', !!newPage.cover);
  } catch (error) {
    console.error('Failed to create styled page:', error);
  }
}
```

### Example - Using Dashless UUID Format

```typescript
import { request as createNotionPage } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_NOTION_PAGE';

async function createPageWithDashlessUUID() {
  try {
    const newPage = await createNotionPage({
      parent_id: '598337872cf94fdf8782e53db20768a5', // Dashless format
      title: 'Meeting Notes - Jan 2024',
      icon: '📝'
    });
    
    console.log('Page created successfully:', newPage.id);
  } catch (error) {
    console.error('Error:', error);
  }
}
```

## Error Handling

The function may throw errors in the following cases:

### Missing Required Parameters

```typescript
// ❌ Throws: "Missing required parameter: parent_id"
await createNotionPage({ title: 'My Page' });

// ❌ Throws: "Missing required parameter: title"
await createNotionPage({ parent_id: '59833787-2cf9-4fdf-8782-e53db20768a5' });
```

### Invalid Parent ID

```typescript
// ❌ May throw error if parent_id doesn't exist or is malformed
await createNotionPage({
  parent_id: 'invalid-uuid',
  title: 'My Page'
});
```

### MCP Tool Execution Failures

```typescript
// Handle MCP-level errors
try {
  const page = await createNotionPage({
    parent_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
    title: 'My Page'
  });
} catch (error) {
  if (error instanceof Error) {
    // Possible errors:
    // - "Invalid MCP response format: missing content[0].text"
    // - "Failed to parse MCP response JSON: ..."
    // - "MCP tool execution failed"
    // - "MCP tool returned successful response but no data"
    console.error('Error creating page:', error.message);
  }
}
```

## Best Practices

1. **Always obtain valid parent IDs first**: Use search or list operations to get valid UUIDs
2. **Use UUID format for parent_id**: More reliable than using page titles
3. **Validate cover URLs**: Ensure cover image URLs are publicly accessible
4. **Handle emoji icons carefully**: Use single emoji characters only
5. **Implement proper error handling**: Wrap calls in try-catch blocks
6. **Check response data**: Verify the returned page data meets your requirements

## Common Use Cases

- Creating project pages in a workspace
- Adding meeting notes to a database
- Generating report pages programmatically
- Building automated documentation systems
- Creating task pages in project management databases

## Related Operations

- **Search Pages**: Find existing pages to use as parents
- **List Databases**: Get database IDs to create pages within
- **Update Page**: Modify page properties after creation
- **Add Content**: Add blocks/content to the newly created page