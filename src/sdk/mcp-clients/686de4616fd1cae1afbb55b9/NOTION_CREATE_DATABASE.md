# Notion Create Database - Cheatsheet

## Overview

This module provides a function to create a new database in Notion as a child of a specified page.

**CRITICAL**: The parent_id MUST be a page ID, not a database ID. Databases can only be created as children of pages, not as children of other databases.

## Installation/Import

```typescript
import { request as createNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_DATABASE';
```

## Function Signature

```typescript
async function request(params: CreateDatabaseParams): Promise<CreateDatabaseData>
```

## Parameters

### `CreateDatabaseParams`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `parent_id` | `string` | ✅ Yes | **MUST BE A PAGE ID** (not a database ID). Valid UUID format with or without hyphens. Use NOTION_SEARCH_NOTION_PAGE with filter_value='page' to find valid page IDs. |
| `title` | `string` | ✅ Yes | The desired title for the new database. Will be converted to Notion's rich text format. |
| `properties` | `PropertySchema[]` | ❌ No | Optional array defining the database schema (columns). If not provided, Notion creates a default database with a single 'Name' column of type 'title'. |

### `PropertySchema`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | ✅ Yes | Name of the property/column |
| `type` | `string` | ✅ Yes | Property type: 'title', 'rich_text', 'number', 'select', 'multi_select', 'date', 'people', 'files', 'checkbox', 'url', 'email', 'phone_number', 'formula', 'relation', 'rollup', 'status', etc. |
| `database_id` | `string` | ⚠️ Conditional | Required when type is 'relation'. UUID of the related database. |
| `relation_type` | `string` | ❌ No | Relationship type: 'single_property' or 'dual_property'. Default: 'single_property' |

**Important**: When providing properties, you MUST include at least one property of type 'title'.

## Return Value

Returns a `Promise<CreateDatabaseData>` containing:

- `id`: Unique identifier for the created database (UUID)
- `title`: Array of rich text objects representing the database title
- `properties`: Schema definition of database properties/columns
- `parent`: Parent location information
- `url`: The URL of the database in Notion
- `created_time`: ISO 8601 timestamp when created
- `last_edited_time`: ISO 8601 timestamp when last edited
- `archived`: Whether the database is archived
- `is_inline`: Whether the database appears inline or as full page
- And many more fields...

## Usage Examples

### Example 1: Create a Simple Database

```typescript
import { request as createNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_DATABASE';

async function createSimpleDatabase() {
  try {
    const database = await createNotionDatabase({
      parent_id: 'a1b2c3d4-e5f6-7890-1234-567890abcdef', // Must be a page ID
      title: 'Project Tasks'
    });
    
    console.log('Database created:', database.id);
    console.log('Database URL:', database.url);
  } catch (error) {
    console.error('Failed to create database:', error);
  }
}
```

### Example 2: Create a Database with Custom Properties

```typescript
import { request as createNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_DATABASE';

async function createProjectDatabase() {
  try {
    const database = await createNotionDatabase({
      parent_id: '278f3c83adc5819bbd39e2fae4411d97', // Must be a page ID
      title: 'Q3 Content Calendar',
      properties: [
        { name: 'Content Title', type: 'title' },
        { name: 'Due Date', type: 'date' },
        { name: 'Status', type: 'select' },
        { name: 'Assignee', type: 'people' },
        { name: 'Notes', type: 'rich_text' },
        { name: 'Published', type: 'checkbox' }
      ]
    });
    
    console.log('Database created with custom properties');
    console.log('Database ID:', database.id);
    console.log('Properties:', Object.keys(database.properties));
  } catch (error) {
    console.error('Failed to create database:', error);
  }
}
```

### Example 3: Create a Database with Relation Property

```typescript
import { request as createNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_DATABASE';

async function createRelatedDatabase() {
  try {
    const database = await createNotionDatabase({
      parent_id: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
      title: 'Tasks',
      properties: [
        { name: 'Task Name', type: 'title' },
        { 
          name: 'Related Project', 
          type: 'relation',
          database_id: 'b2c3d4e5-f6a7-8901-2345-678901bcdef0', // Related database UUID
          relation_type: 'single_property'
        },
        { name: 'Priority', type: 'select' }
      ]
    });
    
    console.log('Database with relation created:', database.id);
  } catch (error) {
    console.error('Failed to create database:', error);
  }
}
```

## Error Handling

The function may throw errors in the following cases:

1. **Missing Required Parameters**: If `parent_id` or `title` is not provided
2. **Invalid parent_id Format**: If the parent_id is not a valid UUID format
3. **Invalid parent_id Type**: If you provide a database ID instead of a page ID (API will return error: "Can't create databases parented by a database")
4. **Missing Title Property**: If properties array is provided but doesn't include at least one 'title' type property
5. **Missing database_id for Relation**: If a relation property doesn't include the required `database_id` field
6. **Permission Error**: If the page is not shared with your integration (404 error)
7. **MCP Response Error**: If the MCP tool execution fails or returns an error
8. **JSON Parse Error**: If the response cannot be parsed

### Error Handling Example

```typescript
import { request as createNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_CREATE_DATABASE';

async function createDatabaseWithErrorHandling() {
  try {
    const database = await createNotionDatabase({
      parent_id: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
      title: 'My Database',
      properties: [
        { name: 'Name', type: 'title' },
        { name: 'Status', type: 'select' }
      ]
    });
    
    return database;
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('parent_id')) {
        console.error('Invalid parent page ID:', error.message);
      } else if (error.message.includes('404')) {
        console.error('Page not found or not shared with integration');
      } else if (error.message.includes('parented by a database')) {
        console.error('Cannot create database as child of another database - use a page ID');
      } else {
        console.error('Unexpected error:', error.message);
      }
    }
    throw error;
  }
}
```

## Important Notes

1. **Page ID vs Database ID**: Always use a page ID for `parent_id`, never a database ID. Use `NOTION_SEARCH_NOTION_PAGE` with `filter_value='page'` to find valid page IDs.

2. **Integration Permissions**: The page must be shared with your Notion integration, otherwise you'll receive a 404 error.

3. **Title Property Required**: When providing custom properties, you must include at least one property of type 'title'.

4. **Relation Properties**: For relation type properties, you must provide the `database_id` field with a valid UUID of the related database.

5. **Default Database**: If you don't provide properties, Notion creates a default database with a single 'Name' column of type 'title'.

6. **UUID Format**: The parent_id accepts UUIDs with or without hyphens (e.g., both `a1b2c3d4-e5f6-7890-1234-567890abcdef` and `a1b2c3d4e5f678901234567890abcdef` are valid).