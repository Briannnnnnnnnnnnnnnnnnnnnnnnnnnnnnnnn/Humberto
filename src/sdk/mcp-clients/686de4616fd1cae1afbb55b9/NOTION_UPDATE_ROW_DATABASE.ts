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
 * Property value object for updating database row properties
 */
export interface PropertyValue {
  /** Name of the property */
  name: string;
  /** Type of the property. Common types: title (ONE per database), rich_text, number, select (for dropdowns), multi_select, date, people, files, checkbox, url, email, phone_number, relation. ⚠️ IMPORTANT: Use 'select' for dropdown properties - NOT 'status'. The 'status' type is a SPECIAL Notion property type (with 'To-do', 'In progress', 'Complete' groups) that most databases do NOT have. If your property shows a simple dropdown list, use 'select' even if the property is NAMED 'Status'. Read-only types (auto-skipped): created_time, created_by, last_edited_time, last_edited_by, formula, rollup, unique_id. */
  type: 'title' | 'rich_text' | 'number' | 'select' | 'multi_select' | 'date' | 'people' | 'files' | 'checkbox' | 'url' | 'email' | 'phone_number' | 'formula' | 'relation' | 'rollup' | 'status' | 'created_time' | 'created_by' | 'last_edited_time';
  /** Value of the property, it will be dependent on the type of the property
For types --> value should be
- title, rich_text - text ex. "Hello World" (IMPORTANT: max 2000 characters, longer text will be truncated)
- number - number ex. 23.4
- select - A SINGLE option name (NO COMMAS allowed). Ex: "India". For multiple values, use multi_select instead.
- multi_select - comma separated values ex. "India,USA" (for multiple choices)
- date - ISO 8601 format. Single date: "2021-05-11" or "2021-05-11T11:00:00.000-04:00". Date range: "2021-05-11/2021-05-15" or "2021-05-11T11:00:00.000-04:00/2021-05-15T17:00:00.000-04:00" (start/end separated by forward slash).
- people - comma separated Notion USER UUIDs (NOT names). Format: "12345678-1234-1234-1234-123456789abc" or "12345678-1234-1234-1234-123456789abc,87654321-4321-4321-4321-cba987654321" for multiple users. Use the NOTION_LIST_USERS action to find valid user UUIDs.
- relation - comma separated Notion PAGE UUIDs (NOT titles). Format: "12345678-1234-1234-1234-123456789abc" or "12345678-1234-1234-1234-123456789abc,87654321-4321-4321-4321-cba987654321" for multiple relations. Use NOTION_QUERY_DATABASE to find valid page UUIDs.
- url - a url.
- files - comma separated HTTPS URLs only. Local file paths (file://), HTTP URLs, and other protocols are NOT supported. Files must be hosted on a public web server or cloud storage with SSL (e.g., AWS S3, Google Cloud Storage, Dropbox). Example: "https://example.com/file.pdf" or "https://s3.amazonaws.com/bucket/doc.pdf,https://example.com/image.png"
- checkbox - "True" or "False"
 */
  value: string;
}

/**
 * Input parameters for updating a Notion database row
 */
export interface UpdateNotionRowParams {
  /** REQUIRED: The page UUID of the database row to update. This is a PAGE ID (not a database ID). A database row in Notion is actually a page - use the page's UUID here. Format: 32-character UUID with hyphens (e.g., '59833787-2cf9-4fdf-8782-e53db20768a5'). NOT a URL or page title. Find this ID in the page URL or via 'Copy link' in Notion. NOTE: To update DATABASE structure/schema, use NOTION_UPDATE_SCHEMA_DATABASE instead. This action only updates individual rows/pages within a database. */
  row_id: string;
  /** URL of an external image to be used as the cover for the page (e.g., 'https://google.com/image.png'). */
  cover?: string;
  /** If true, the row (page) will be archived, effectively deleting it from the active view. If the page is already archived, the action will return success with the current page state. If false, the row will be updated with other provided data. */
  delete_row?: boolean;
  /** The emoji to be used as the icon for the page. Must be a single emoji character (e.g., '😻', '🤔'). */
  icon?: string;
  /** List of properties to update. Each property requires: (1) 'name' - exact property name as shown in Notion, (2) 'type' - the property type (title, rich_text, number, select, status, multi_select, date, people, relation, checkbox, url, email, phone_number, files), (3) 'value' - formatted according to type. IMPORTANT: Verify property names exist in the database and match the exact case. Use 'status' type for Status properties, NOT 'select'. Properties not listed will remain unchanged. Note: Read-only properties (created_time, created_by, last_edited_time, last_edited_by, formula, rollup, unique_id) will be automatically skipped if included. Concurrent updates may cause 409 Conflict errors - retry if this occurs. */
  properties?: PropertyValue[];
}

/**
 * Notion-hosted file object
 */
export interface NotionHostedFile {
  /** Authenticated URL to the file, valid for one hour. */
  url: string;
  /** ISO 8601 timestamp when the URL expires. */
  expiry_time: string;
}

/**
 * File uploaded via API
 */
export interface FileUploadObject {
  /** UUID of the uploaded file object. */
  id: string;
}

/**
 * External file reference
 */
export interface ExternalFileObject {
  /** Link to the externally hosted content. */
  url: string;
}

/**
 * Cover with Notion-hosted file
 */
export interface CoverWithHosted {
  /** Type of file. */
  type: 'file';
  /** Notion-hosted file object. */
  file: NotionHostedFile;
}

/**
 * Cover with uploaded file
 */
export interface CoverWithUpload {
  /** Type of file. */
  type: 'file_upload';
  /** File uploaded via API. */
  file_upload: FileUploadObject;
}

/**
 * Cover with external URL
 */
export interface CoverWithExternal {
  /** Type of file. */
  type: 'external';
  /** External file reference. */
  external: ExternalFileObject;
}

/**
 * Page cover image file object
 */
export type Cover = CoverWithHosted | CoverWithUpload | CoverWithExternal;

/**
 * Custom emoji object
 */
export interface CustomEmojiObject {
  /** Unique identifier for the custom emoji. */
  id: string;
  /** Display name of the custom emoji. */
  name: string;
  /** HTTPS URL to the emoji image. */
  url: string;
}

/**
 * Standard emoji icon
 */
export interface EmojiIcon {
  /** Always "emoji". */
  type: 'emoji';
  /** The emoji character (e.g., '😻'). */
  emoji: string;
}

/**
 * Custom emoji icon
 */
export interface CustomEmojiIcon {
  /** Always "custom_emoji". */
  type: 'custom_emoji';
  /** Custom emoji object. */
  custom_emoji: CustomEmojiObject;
}

/**
 * File icon with Notion-hosted file
 */
export interface FileIconWithHosted {
  /** Type of file. */
  type: 'file';
  /** Notion-hosted file object. */
  file: NotionHostedFile;
}

/**
 * File icon with uploaded file
 */
export interface FileIconWithUpload {
  /** Type of file. */
  type: 'file_upload';
  /** File uploaded via API. */
  file_upload: FileUploadObject;
}

/**
 * File icon with external URL
 */
export interface FileIconWithExternal {
  /** Type of file. */
  type: 'external';
  /** External file reference. */
  external: ExternalFileObject;
}

/**
 * Page icon, which can be an emoji or a file object
 */
export type Icon = EmojiIcon | CustomEmojiIcon | FileIconWithHosted | FileIconWithUpload | FileIconWithExternal;

/**
 * Partial user object representing a Notion user
 */
export interface PartialUser {
  /** Always "user". */
  object: 'user';
  /** Unique identifier for the user in UUID format. */
  id: string;
}

/**
 * Parent is a database
 */
export interface DatabaseParent {
  /** Always "database_id". */
  type: 'database_id';
  /** The database identifier in UUIDv4 format. */
  database_id: string;
}

/**
 * Parent is a data source
 */
export interface DataSourceParent {
  /** Always "data_source_id". */
  type: 'data_source_id';
  /** The data source identifier in UUIDv4 format. */
  data_source_id: string;
  /** The parent database identifier in UUIDv4 format. */
  database_id: string;
}

/**
 * Parent is a page
 */
export interface PageParent {
  /** Always "page_id". */
  type: 'page_id';
  /** The page identifier in UUIDv4 format. */
  page_id: string;
}

/**
 * Parent is the workspace
 */
export interface WorkspaceParent {
  /** Always "workspace". */
  type: 'workspace';
  /** Always true. */
  workspace: true;
}

/**
 * Parent is a block
 */
export interface BlockParent {
  /** Always "block_id". */
  type: 'block_id';
  /** The block identifier in UUIDv4 format. */
  block_id: string;
}

/**
 * Information about the page's parent. The structure depends on the parent type.
 */
export type Parent = DatabaseParent | DataSourceParent | PageParent | WorkspaceParent | BlockParent;

/**
 * Generic property value with dynamic structure based on type.
 * 
 * The property value contains common fields (id, type) plus a type-specific field
 * that matches the property type name (e.g., 'title', 'rich_text', 'select', etc.).
 * Extra fields are allowed to capture the dynamic type-specific data.
 */
export interface GenericPropertyValue {
  /** Property identifier. */
  id: string;
  /** Property type (e.g., 'title', 'rich_text', 'number', 'select', 'multi_select', 'date', 'people', 'files', 'checkbox', 'url', 'email', 'phone_number', 'formula', 'relation', 'rollup', 'created_time', 'created_by', 'last_edited_time', 'last_edited_by', 'status', 'unique_id', 'verification'). */
  type: string;
  [key: string]: any;
}

/**
 * Updated Notion database row data
 */
export interface UpdatedNotionRowData {
  /** Always "page". Identifies the type of object. */
  object: 'page';
  /** Unique identifier for the page in UUIDv4 format. */
  id: string;
  /** Date and time when this page was created, in ISO 8601 format. */
  created_time?: string;
  /** Date and time when this page was last updated, in ISO 8601 format. */
  last_edited_time?: string;
  /** Whether the page is archived (deleted). */
  archived?: boolean;
  /** Whether the page is in the trash. */
  in_trash?: boolean;
  /** Page icon, which can be an emoji or a file object. */
  icon?: Icon;
  /** Page cover image file object. */
  cover?: Cover;
  /** Property values of the page. Keys correspond to property names defined in the parent database schema, and values are property value objects specific to each property type. */
  properties?: Record<string, GenericPropertyValue>;
  /** Information about the page's parent. The structure depends on the parent type. */
  parent?: Parent;
  /** The URL of the Notion page. */
  url?: string;
  /** The public URL of the page if it has been published to the web, otherwise null. */
  public_url?: string | null;
  /** Partial user object representing a Notion user. */
  created_by?: PartialUser;
  /** Partial user object representing a Notion user. */
  last_edited_by?: PartialUser;
  /** Message from the execution layer explaining any special handling performed. */
  composio_execution_message?: string;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface UpdateNotionRowResponse {
  /** Whether or not the action execution was successful or not */
  successful: boolean;
  /** Data from the action execution */
  data?: UpdatedNotionRowData;
  /** Error if any occurred during the execution of the action */
  error?: string;
}

/**
 * Updates a row (page) in a Notion database with new property values, icon, cover, or archives it.
 * 
 * This function allows you to modify an existing database row by updating its properties,
 * changing its icon or cover image, or archiving (deleting) it. Each database row in Notion
 * is actually a page, so you need to provide the page UUID (not the database ID).
 * 
 * @param params - The input parameters for updating the database row
 * @returns Promise resolving to the updated page data
 * @throws Error if row_id is missing or if the tool execution fails
 *
 * @example
 * const result = await request({
 *   row_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
 *   properties: [
 *     { name: 'Status', type: 'select', value: 'In Progress' },
 *     { name: 'Priority', type: 'number', value: '5' }
 *   ]
 * });
 */
export async function request(params: UpdateNotionRowParams): Promise<UpdatedNotionRowData> {
  // Validate required parameters
  if (!params.row_id) {
    throw new Error('Missing required parameter: row_id');
  }

  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, UpdateNotionRowParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_UPDATE_ROW_DATABASE',
    params
  );

  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }

  let toolData: UpdateNotionRowResponse;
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