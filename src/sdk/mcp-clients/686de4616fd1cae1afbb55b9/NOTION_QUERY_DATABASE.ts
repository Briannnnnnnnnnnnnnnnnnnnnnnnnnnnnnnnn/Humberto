import { callMCPTool } from '@/sdk/core/mcp-client';

/**
 * MCP Response wrapper interface - MANDATORY
 * All MCP tools return responses in this wrapped format
 */
interface MCPToolResponse {
  content: Array<{
    type: "text";
    text: string; // JSON string containing actual tool data
  }>;
}

/**
 * Sort rule for ordering database query results
 */
export interface Sort {
  /**
   * The name of a database property/column to sort by, or a timestamp field.
   * For database properties: Must match an existing property name exactly (case-sensitive).
   * For timestamps: Use 'created_time' or 'last_edited_time' (case-insensitive, spaces allowed).
   */
  property_name: string;
  
  /**
   * Sort direction: True for ascending (A→Z, oldest→newest), False for descending (Z→A, newest→oldest).
   */
  ascending: boolean;
}

/**
 * Input parameters for querying a Notion database
 */
export interface QueryDatabaseParams {
  /**
   * The UUID of the Notion DATABASE to query (32-character hex string, optionally with hyphens).
   * IMPORTANT: This must be a DATABASE ID, not a page ID. Pages and databases are different object types in Notion.
   * A database is a collection/table that contains pages as rows. If you have a page ID, you cannot use it here.
   * How to obtain a database ID: Use NOTION_SEARCH_NOTION_PAGE with filter_value='database' to list accessible databases,
   * or find it in the Notion URL of a database view (the 32-char ID after the workspace name).
   * Common error: If you receive 'validation_error' with message 'Provided ID is a page, not a database',
   * you have passed a page ID instead of a database ID.
   * Format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx or xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   */
  database_id: string;
  
  /**
   * Number of items (database rows/pages) to return per request. Valid range: 1-100. Default is 100.
   * The API may return fewer items than requested if that's all that's available.
   */
  page_size?: number;
  
  /**
   * List of sort rules to order the database query results. Each sort rule must specify:
   * 'property_name' (name of database property or timestamp field) and 'ascending' (True/False).
   * For database properties: names must match exactly (case-sensitive).
   * For timestamps: use 'created_time' or 'last_edited_time' (case-insensitive).
   * Multiple sorts are applied in the order specified.
   */
  sorts?: Sort[] | null;
  
  /**
   * A pagination cursor for fetching the next page of results. Must be a valid UUID string
   * (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx) obtained from the 'next_cursor' field
   * of a previous query response. Do not use placeholder values. If omitted, returns the first page.
   */
  start_cursor?: string | null;
}

/**
 * External file details
 */
export interface ExternalFileDetails {
  /**
   * Link to the externally hosted content.
   */
  url: string;
}

/**
 * Notion-hosted file details
 */
export interface NotionHostedFileDetails {
  /**
   * Authenticated HTTP GET URL to the file, valid for one hour.
   */
  url: string;
  
  /**
   * ISO 8601 timestamp when the URL expires.
   */
  expiry_time: string;
}

/**
 * External cover image
 */
export interface ExternalCover {
  type: "external";
  external: ExternalFileDetails;
}

/**
 * Notion-hosted file cover image
 */
export interface NotionHostedFileCover {
  type: "file";
  file: NotionHostedFileDetails;
}

/**
 * Emoji icon
 */
export interface EmojiIcon {
  type: "emoji";
  emoji: string;
}

/**
 * Custom emoji details
 */
export interface CustomEmojiDetails {
  /**
   * Unique identifier for the custom emoji.
   */
  id: string;
  
  /**
   * Display name of the custom emoji.
   */
  name: string;
  
  /**
   * S3-hosted URL to the emoji image.
   */
  url: string;
}

/**
 * Custom emoji icon
 */
export interface CustomEmojiIcon {
  type: "custom_emoji";
  custom_emoji: CustomEmojiDetails;
}

/**
 * External icon
 */
export interface ExternalIcon {
  type: "external";
  external: ExternalFileDetails;
}

/**
 * Notion-hosted file icon
 */
export interface NotionHostedFileIcon {
  type: "file";
  file: NotionHostedFileDetails;
}

/**
 * Partial user object
 */
export interface PartialUser {
  object: "user";
  
  /**
   * Unique identifier for the user.
   */
  id: string;
}

/**
 * Database parent reference
 */
export interface DatabaseParent {
  type: "database_id";
  
  /**
   * UUID of the parent database.
   */
  database_id: string;
}

/**
 * Data source parent reference
 */
export interface DataSourceParent {
  type: "data_source_id";
  
  /**
   * UUID of the parent data source.
   */
  data_source_id: string;
  
  /**
   * UUID of the parent database for convenience.
   */
  database_id: string;
}

/**
 * Page parent reference
 */
export interface PageParent {
  type: "page_id";
  
  /**
   * UUID of the parent page.
   */
  page_id: string;
}

/**
 * Block parent reference
 */
export interface BlockParent {
  type: "block_id";
  
  /**
   * UUID of the parent block.
   */
  block_id: string;
}

/**
 * Workspace parent reference
 */
export interface WorkspaceParent {
  type: "workspace";
  
  /**
   * Always true for workspace-level pages.
   */
  workspace: true;
}

/**
 * Page object returned from database query
 */
export interface PageObject {
  /**
   * Always 'page' for page objects.
   */
  object: "page";
  
  /**
   * Unique identifier for the page (UUIDv4 format).
   */
  id: string;
  
  /**
   * ISO 8601 timestamp of when the page was created.
   */
  created_time?: string | null;
  
  /**
   * Partial user object representing the page creator.
   */
  created_by?: PartialUser | null;
  
  /**
   * ISO 8601 timestamp of the most recent modification.
   */
  last_edited_time?: string | null;
  
  /**
   * Partial user object representing the last editor.
   */
  last_edited_by?: PartialUser | null;
  
  /**
   * Whether the page is archived.
   */
  archived?: boolean | null;
  
  /**
   * Whether the page is in trash.
   */
  in_trash?: boolean | null;
  
  /**
   * Page icon, can be an emoji or file object.
   */
  icon?: EmojiIcon | CustomEmojiIcon | ExternalIcon | NotionHostedFileIcon | null;
  
  /**
   * Page cover image, can be an external or Notion-hosted file.
   */
  cover?: ExternalCover | NotionHostedFileCover | null;
  
  /**
   * Property values of the page, conforming to the parent database schema.
   * Each property has an id, type, and type-specific value object.
   */
  properties?: Record<string, any> | null;
  
  /**
   * Reference to the parent container (database, data_source, page, block, or workspace).
   */
  parent?: DatabaseParent | DataSourceParent | PageParent | BlockParent | WorkspaceParent | null;
  
  /**
   * The Notion URL of the page.
   */
  url?: string | null;
  
  /**
   * The public URL of the page if it has been published to the web, otherwise null.
   */
  public_url?: string | null;
}

/**
 * Output data from querying a Notion database
 */
export interface QueryDatabaseData {
  /**
   * Always 'list' for paginated responses.
   */
  object?: "list" | null;
  
  /**
   * Array of Page and/or Database objects matching the query criteria.
   */
  results?: PageObject[] | null;
  
  /**
   * Pagination cursor for retrieving the next page of results. Null if there are no more results.
   */
  next_cursor?: string | null;
  
  /**
   * Whether there are more results available beyond the current page.
   */
  has_more?: boolean | null;
  
  /**
   * The type of items in the results array, typically 'page_or_database'.
   */
  type?: string | null;
  
  /**
   * Unique identifier for tracking the API request.
   */
  request_id?: string | null;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface QueryDatabaseResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;
  
  /**
   * Data from the action execution
   */
  data: QueryDatabaseData;
  
  /**
   * Error if any occurred during the execution of the action
   */
  error?: string | null;
}

/**
 * Queries a Notion database and returns matching pages with their properties.
 * 
 * This function retrieves pages from a specified Notion database with support for:
 * - Pagination (up to 100 items per request)
 * - Sorting by database properties or timestamps
 * - Cursor-based navigation for large result sets
 * 
 * @param params - The input parameters for querying the database
 * @param params.database_id - The UUID of the Notion database to query (required)
 * @param params.page_size - Number of items to return (1-100, default: 100)
 * @param params.sorts - Optional array of sort rules to order results
 * @param params.start_cursor - Optional pagination cursor from previous response
 * @returns Promise resolving to the query results with page objects and pagination info
 * @throws Error if database_id is missing or if the tool execution fails
 * 
 * @example
 * const result = await request({
 *   database_id: '260beeb0-57b4-80df-acc9-c3620f730dee',
 *   page_size: 50,
 *   sorts: [{ property_name: 'created_time', ascending: false }]
 * });
 */
export async function request(params: QueryDatabaseParams): Promise<QueryDatabaseData> {
  // Validate required parameters
  if (!params.database_id) {
    throw new Error('Missing required parameter: database_id');
  }
  
  // Validate database_id format (32 characters minimum)
  if (params.database_id.replace(/-/g, '').length < 32) {
    throw new Error('Invalid database_id: must be at least 32 characters (UUID format)');
  }
  
  // Validate page_size if provided
  if (params.page_size !== undefined && (params.page_size < 1 || params.page_size > 100)) {
    throw new Error('Invalid page_size: must be between 1 and 100');
  }
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, QueryDatabaseParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_QUERY_DATABASE',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: QueryDatabaseResponse;
  try {
    toolData = JSON.parse(mcpResponse.content[0].text);
  } catch (parseError) {
    throw new Error(
      `Failed to parse MCP response JSON: ${
        parseError instanceof Error ? parseError.message : 'Unknown error'
      }`
    );
  }
  
  if (!toolData.successful) {
    throw new Error(toolData.error || 'MCP tool execution failed');
  }
  
  if (!toolData.data) {
    throw new Error('MCP tool returned successful response but no data');
  }
  
  return toolData.data;
}