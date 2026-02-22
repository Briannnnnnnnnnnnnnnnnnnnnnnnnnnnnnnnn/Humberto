# Notion Fetch Database - Cheatsheet

## Overview

This module provides functionality to fetch metadata and schema information for a Notion database. It retrieves the complete structure including properties, title, description, icon, cover, and schema definitions.

## Installation/Import

```typescript
import { request as fetchNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE';
```

## Function Signature

```typescript
async function request(params: FetchDatabaseParams): Promise<NotionDatabaseData>
```

## Parameters

### FetchDatabaseParams

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `database_id` | `string` | Yes | The unique identifier (UUID format) of the Notion database. Must be a DATABASE ID, not a page ID. |

**Example:**
```typescript
{
  database_id: "2c843c10-7ecd-8144-8837-d577eb34cf6f"
}
```

**Important Notes:**
- Database IDs and page IDs use the same UUID format and cannot be distinguished by format alone
- To obtain valid database IDs, use `NOTION_SEARCH_NOTION_PAGE` with `filter_value='database'`
- Database IDs can be found in:
  1. Search results with `object='database'`
  2. Database URLs like `notion.so/{database_id}`
  3. `parent.database_id` in page objects

## Return Value

### NotionDatabaseData

The function returns a comprehensive database object containing:

| Field | Type | Description |
|-------|------|-------------|
| `object` | `string` | Always 'database' |
| `id` | `string` | Unique database identifier (UUID) |
| `title` | `RichTextObject[]` | Database name/title |
| `properties` | `Record<string, DatabasePropertySchema>` | Database schema (columns) |
| `description` | `RichTextObject[]` | Database description |
| `icon` | `Icon` | Database icon (emoji or file) |
| `cover` | `Cover` | Cover image |
| `parent` | `Parent` | Parent location (page/workspace/block) |
| `url` | `string` | URL in Notion workspace |
| `created_time` | `string` | ISO 8601 creation timestamp |
| `last_edited_time` | `string` | ISO 8601 last edit timestamp |
| `is_inline` | `boolean` | Whether displayed inline or full-page |
| `in_trash` | `boolean` | Whether in trash |
| `public_url` | `string \| null` | Public URL if published |

### Database Properties Schema

The `properties` field contains the database schema as a map where:
- **Key**: Property name (column name)
- **Value**: Property schema object with:
  - `id`: Unique property identifier
  - `name`: Display name
  - `type`: Property type (title, rich_text, number, select, multi_select, date, people, files, checkbox, url, email, phone_number, formula, relation, rollup, created_time, created_by, last_edited_time, last_edited_by, status, unique_id, verification, button)
  - Type-specific configuration (e.g., `select.options`, `formula.expression`, `number.format`)

## Usage Examples

### Basic Usage

```typescript
import { request as fetchNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE';

async function getDatabaseInfo() {
  try {
    const database = await fetchNotionDatabase({
      database_id: '2c843c10-7ecd-8144-8837-d577eb34cf6f'
    });
    
    console.log('Database Name:', database.title[0].plain_text);
    console.log('Database URL:', database.url);
    console.log('Is Inline:', database.is_inline);
    
    return database;
  } catch (error) {
    console.error('Failed to fetch database:', error);
    throw error;
  }
}
```

### Accessing Database Schema

```typescript
import { request as fetchNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE';

async function analyzeDatabaseSchema() {
  const database = await fetchNotionDatabase({
    database_id: '2c843c10-7ecd-8144-8837-d577eb34cf6f'
  });
  
  // Get all property names
  const propertyNames = Object.keys(database.properties || {});
  console.log('Properties:', propertyNames);
  
  // Analyze each property
  for (const [propName, propSchema] of Object.entries(database.properties || {})) {
    console.log(`Property: ${propName}`);
    console.log(`  Type: ${propSchema.type}`);
    console.log(`  ID: ${propSchema.id}`);
    
    // Access type-specific configuration
    if (propSchema.type === 'select' && propSchema.select) {
      console.log(`  Options:`, propSchema.select.options?.map(opt => opt.name));
    }
    
    if (propSchema.type === 'formula' && propSchema.formula) {
      console.log(`  Expression:`, propSchema.formula.expression);
    }
    
    if (propSchema.type === 'number' && propSchema.number) {
      console.log(`  Format:`, propSchema.number.format);
    }
  }
}
```

### Working with Database Metadata

```typescript
import { request as fetchNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE';

async function getDatabaseMetadata() {
  const database = await fetchNotionDatabase({
    database_id: '2c843c10-7ecd-8144-8837-d577eb34cf6f'
  });
  
  // Get database title
  const title = database.title.map(t => t.plain_text).join('');
  
  // Get database description
  const description = database.description
    ?.map(d => d.plain_text)
    .join('') || 'No description';
  
  // Get icon
  const icon = database.icon?.type === 'emoji' 
    ? database.icon.emoji 
    : 'No icon';
  
  // Get parent information
  const parentType = database.parent.type;
  const parentId = database.parent.page_id || 
                   database.parent.block_id || 
                   'workspace';
  
  return {
    title,
    description,
    icon,
    parentType,
    parentId,
    createdTime: database.created_time,
    lastEditedTime: database.last_edited_time,
    isPublic: !!database.public_url
  };
}
```

## Error Handling

The function may throw errors in the following cases:

1. **Missing Required Parameter**
   ```typescript
   Error: Missing required parameter: database_id
   ```

2. **Invalid MCP Response**
   ```typescript
   Error: Invalid MCP response format: missing content[0].text
   ```

3. **JSON Parse Error**
   ```typescript
   Error: Failed to parse MCP response JSON: [error details]
   ```

4. **Tool Execution Failure**
   ```typescript
   Error: MCP tool execution failed
   // or with specific error message from the tool
   Error: [specific error from Notion API]
   ```

5. **Missing Data in Response**
   ```typescript
   Error: MCP tool returned successful response but no data
   ```

### Error Handling Example

```typescript
import { request as fetchNotionDatabase } from '@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE';

async function safelyFetchDatabase(databaseId: string) {
  try {
    const database = await fetchNotionDatabase({ database_id: databaseId });
    return { success: true, data: database };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Missing required parameter')) {
        console.error('Database ID is required');
      } else if (error.message.includes('Invalid MCP response')) {
        console.error('Communication error with MCP server');
      } else if (error.message.includes('Failed to parse')) {
        console.error('Invalid response format from server');
      } else {
        console.error('Failed to fetch database:', error.message);
      }
    }
    return { success: false, error };
  }
}
```

## Common Use Cases

1. **Retrieve Database Schema**: Get all property definitions to understand database structure
2. **Display Database Info**: Show database title, description, and metadata in UI
3. **Validate Database Structure**: Check if required properties exist before operations
4. **Build Dynamic Forms**: Generate forms based on database property types
5. **Database Migration**: Analyze schema before migrating or syncing data
6. **Property Analysis**: Understand property types, options, and configurations

## Notes

- The `properties` field contains the complete schema only in API version 2022-06-28
- In API version 2025-09-03, use `data_sources` array to access schema via data source APIs
- Some fields like `archived`, `created_by`, and `last_edited_by` may not be present in newer API versions
- Database IDs must be valid UUIDs in the format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- The function performs pure schema translation without any connectivity checks