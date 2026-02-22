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
 * Block property type for Notion content blocks
 */
export type NotionBlockProperty =
  | "paragraph"
  | "heading_1"
  | "heading_2"
  | "heading_3"
  | "callout"
  | "to_do"
  | "toggle"
  | "quote"
  | "bulleted_list_item"
  | "numbered_list_item"
  | "file"
  | "image"
  | "video"
  | "divider";

/**
 * Rich text object for Notion content blocks
 * Supports markdown formatting including bold (**text**), italic (*text*), 
 * strikethrough (~~text~~), inline code (`code`), and links ([text](url))
 */
export interface NotionRichText {
  /**
   * The block property of the block to be added
   * @default "paragraph"
   */
  block_property?: NotionBlockProperty;
  
  /**
   * Indicates if the text is bold
   * @default false
   */
  bold?: boolean;
  
  /**
   * Indicates if the text is formatted as code
   * @default false
   */
  code?: boolean;
  
  /**
   * The color of the text background or text itself
   * @default "default"
   * @example "blue_background", "yellow_background", "gray", "purple"
   */
  color?: string;
  
  /**
   * The textual content of the rich text object
   * ENHANCED: Now automatically parses markdown formatting including bold (**text**), 
   * italic (*text*), strikethrough (~~text~~), inline code (`code`), and links ([text](url))
   * Required for paragraph, heading_1, heading_2, heading_3, callout, to_do, toggle, quote
   * @example "Hello World", "This is **bold** and *italic* text", "Visit [our site](https://example.com)"
   */
  content?: string | null;
  
  /**
   * Indicates if the text is italic
   * @default false
   */
  italic?: boolean;
  
  /**
   * The URL of the rich text object or the file to be uploaded or image/video link
   * @example "https://www.google.com"
   */
  link?: string | null;
  
  /**
   * Indicates if the text has strikethrough
   * @default false
   */
  strikethrough?: boolean;
  
  /**
   * Indicates if the text is underlined
   * @default false
   */
  underline?: boolean;
}

/**
 * Property type for Notion database properties
 */
export type NotionPropertyType =
  | "title"
  | "rich_text"
  | "number"
  | "select"
  | "multi_select"
  | "date"
  | "people"
  | "files"
  | "checkbox"
  | "url"
  | "email"
  | "phone_number"
  | "formula"
  | "relation"
  | "rollup"
  | "status"
  | "created_time"
  | "created_by"
  | "last_edited_time";

/**
 * Property value definition for Notion database row
 */
export interface NotionPropertyValue {
  /**
   * Name of the property (must match EXACTLY as it appears in your Notion database)
   * Property names are CASE-SENSITIVE
   */
  name: string;
  
  /**
   * Type of the property (must match the actual property type in your database schema)
   */
  type: NotionPropertyType;
  
  /**
   * Value of the property, formatted according to its type:
   * - title, rich_text: text (max 2000 characters)
   * - number: number as string (e.g., "23.4")
   * - select: option name (e.g., "High")
   * - multi_select: comma-separated option names (e.g., "Work,Personal")
   * - date: ISO 8601 format (e.g., "2024-06-01T12:00:00.000-04:00")
   * - people: comma-separated Notion USER UUIDs
   * - relation: comma-separated Notion PAGE UUIDs
   * - checkbox: "True" or "False"
   * - url: valid URL string
   * - files: comma-separated URLs
   * - email: valid email string
   * - phone_number: phone number string
   */
  value: string;
}

/**
 * Input parameters for inserting a row (page) into a Notion database
 */
export interface InsertRowDatabaseParams {
  /**
   * Identifier (UUID) of the Notion database where the new page (row) will be inserted
   * Can be provided with or without hyphens
   * IMPORTANT: The database must be shared with your integration in Notion settings
   * @example "59833787-2cf9-4fdf-8782-e53db20768a5"
   */
  database_id: string;
  
  /**
   * Property values for the new page
   * CRITICAL: Property names must match EXACTLY as they appear in your database (case-sensitive)
   * Accepts either a list of objects OR a JSON-encoded string representing a list
   * @default []
   */
  properties?: NotionPropertyValue[];
  
  /**
   * A list of NotionRichText objects defining content blocks to append to the new page's body
   * Accepts either a list of objects OR a JSON-encoded string representing a list
   * Note: Notion API limits children to 100 blocks per request
   * @default []
   */
  child_blocks?: NotionRichText[];
  
  /**
   * URL of an external image to set as the page cover
   * The URL must point to a publicly accessible image
   * @example "https://google.com/image.png"
   */
  cover?: string | null;
  
  /**
   * Emoji to be used as the page icon
   * Must be a single emoji character
   * @example "😻", "🤔"
   */
  icon?: string | null;
}

/**
 * External file reference
 */
export interface ExternalFile {
  /**
   * Link to the externally hosted content
   */
  url: string;
}

/**
 * Notion-hosted file with authenticated URL
 */
export interface FileHosted {
  /**
   * Authenticated URL to the file, valid for one hour
   */
  url: string;
  
  /**
   * ISO 8601 timestamp when the URL expires
   */
  expiry_time: string;
}

/**
 * File uploaded via API
 */
export interface FileUploadRef {
  /**
   * UUID of the uploaded file object
   */
  id: string;
}

/**
 * File object that can be Notion-hosted, uploaded, or external
 */
export interface FileObject {
  /**
   * Type of file: 'file', 'file_upload', or 'external'
   */
  type: string;
  
  /**
   * External file URL
   */
  external?: ExternalFile | null;
  
  /**
   * Notion-hosted file data
   */
  file?: FileHosted | null;
  
  /**
   * Uploaded file reference
   */
  file_upload?: FileUploadRef | null;
}

/**
 * Custom emoji object with identifier, name, and URL
 */
export interface CustomEmojiObject {
  /**
   * Unique identifier for the custom emoji
   */
  id: string;
  
  /**
   * Display name of the custom emoji
   */
  name: string;
  
  /**
   * HTTPS URL to the emoji image
   */
  url: string;
}

/**
 * Emoji icon object
 */
export interface EmojiObject {
  /**
   * Type of emoji: 'emoji' or 'custom_emoji'
   */
  type: string;
  
  /**
   * The emoji character (e.g., '😻')
   */
  emoji?: string | null;
  
  /**
   * Custom emoji object, present when type is 'custom_emoji'
   */
  custom_emoji?: CustomEmojiObject | null;
}

/**
 * Person-specific data for user objects
 */
export interface PersonObject {
  /**
   * Email address of the person
   */
  email?: string | null;
}

/**
 * User owner of a bot (simplified to avoid circular reference)
 */
export interface BotOwnerUser {
  /**
   * Always "user"
   */
  object: string;
  
  /**
   * Unique identifier for the user in UUID format
   */
  id: string;
}

/**
 * Owner information for bot users
 */
export interface BotOwner {
  /**
   * Type of owner (e.g., 'workspace' or 'user')
   */
  type: string;
  
  /**
   * User who owns the bot, if applicable
   */
  user?: BotOwnerUser | null;
  
  /**
   * True if the bot is owned by the workspace
   */
  workspace?: boolean | null;
}

/**
 * Bot-specific data for user objects
 */
export interface BotObject {
  /**
   * Owner information for the bot
   */
  owner?: BotOwner | null;
  
  /**
   * Name of the workspace the bot belongs to
   */
  workspace_name?: string | null;
}

/**
 * Partial user object representing a Notion user
 */
export interface PartialUser {
  /**
   * Always "user"
   */
  object: string;
  
  /**
   * Unique identifier for the user in UUID format
   */
  id: string;
  
  /**
   * Display name of the user
   */
  name?: string | null;
  
  /**
   * URL to the user's avatar image
   */
  avatar_url?: string | null;
  
  /**
   * Type of user: 'person' or 'bot'
   */
  type?: string | null;
  
  /**
   * Person-specific data, present when type is 'person'
   */
  person?: PersonObject | null;
  
  /**
   * Bot-specific data, present when type is 'bot'
   */
  bot?: BotObject | null;
}

/**
 * Parent is a data source
 */
export interface ParentDataSource {
  /**
   * Always "data_source_id"
   */
  type: string;
  
  /**
   * The data source identifier in UUIDv4 format
   */
  data_source_id: string;
  
  /**
   * The parent database identifier in UUIDv4 format
   */
  database_id?: string | null;
}

/**
 * Parent is a database
 */
export interface ParentDatabase {
  /**
   * Always "database_id"
   */
  type: string;
  
  /**
   * The database identifier in UUIDv4 format
   */
  database_id: string;
}

/**
 * Parent is a page
 */
export interface ParentPage {
  /**
   * Always "page_id"
   */
  type: string;
  
  /**
   * The page identifier in UUIDv4 format
   */
  page_id: string;
}

/**
 * Parent is the workspace
 */
export interface ParentWorkspace {
  /**
   * Always "workspace"
   */
  type: string;
  
  /**
   * Always true
   */
  workspace: boolean;
}

/**
 * Parent is a block
 */
export interface ParentBlock {
  /**
   * Always "block_id"
   */
  type: string;
  
  /**
   * The block identifier in UUIDv4 format
   */
  block_id: string;
}

/**
 * Parent of the page (database, page, workspace, or block)
 */
export type PageParent = ParentDataSource | ParentDatabase | ParentPage | ParentWorkspace | ParentBlock;

/**
 * Date or date range value
 */
export interface DateValue {
  /**
   * Start date in ISO 8601 format
   */
  start?: string | null;
  
  /**
   * End date in ISO 8601 format (for date ranges)
   */
  end?: string | null;
  
  /**
   * Time zone identifier (e.g., 'America/New_York')
   */
  time_zone?: string | null;
}

/**
 * Text formatting annotations
 */
export interface Annotations {
  /**
   * Whether the text is bold
   */
  bold?: boolean | null;
  
  /**
   * Whether the text is italic
   */
  italic?: boolean | null;
  
  /**
   * Whether the text has strikethrough
   */
  strikethrough?: boolean | null;
  
  /**
   * Whether the text is underlined
   */
  underline?: boolean | null;
  
  /**
   * Whether the text is inline code
   */
  code?: boolean | null;
  
  /**
   * Text color (e.g., 'default', 'gray', 'blue', etc.)
   */
  color?: string | null;
}

/**
 * Link object for rich text
 */
export interface LinkObject {
  /**
   * URL of the link
   */
  url: string;
}

/**
 * Text content within rich text
 */
export interface RichTextText {
  /**
   * The actual text content
   */
  content: string;
  
  /**
   * Link associated with this text, if any
   */
  link?: LinkObject | null;
}

/**
 * Inline LaTeX equation
 */
export interface Equation {
  /**
   * The LaTeX expression
   */
  expression: string;
}

/**
 * Rich text object representing formatted text content
 */
export interface RichTextObject {
  /**
   * Type of rich text: 'text', 'mention', or 'equation'
   */
  type: string;
  
  /**
   * Plain text content without formatting
   */
  plain_text: string;
  
  /**
   * Text content, present when type is 'text'
   */
  text?: RichTextText | null;
  
  /**
   * Formatting annotations for the text
   */
  annotations?: Annotations | null;
  
  /**
   * URL if the text is a link
   */
  href?: string | null;
  
  /**
   * Equation data, present when type is 'equation'
   */
  equation?: Equation | null;
  
  /**
   * Mention data, present when type is 'mention'
   */
  mention?: any | null;
}

/**
 * Option in a select property
 */
export interface SelectOption {
  /**
   * Unique identifier for the option
   */
  id: string;
  
  /**
   * Display name of the option
   */
  name: string;
  
  /**
   * Color of the option tag
   */
  color?: string | null;
}

/**
 * Option in a multi-select property
 */
export interface MultiSelectOption {
  /**
   * Unique identifier for the option
   */
  id: string;
  
  /**
   * Display name of the option
   */
  name: string;
  
  /**
   * Color of the option tag
   */
  color?: string | null;
}

/**
 * Status option value
 */
export interface StatusOption {
  /**
   * Unique identifier for the status
   */
  id: string;
  
  /**
   * Display name of the status
   */
  name: string;
  
  /**
   * Color of the status tag
   */
  color?: string | null;
}

/**
 * Reference to a related page
 */
export interface RelationRef {
  /**
   * UUID of the related page
   */
  id: string;
}

/**
 * File item in a files property
 */
export interface FileItem {
  /**
   * Name of the file
   */
  name: string;
  
  /**
   * Type of file: 'file', 'file_upload', or 'external'
   */
  type: string;
  
  /**
   * External file URL
   */
  external?: ExternalFile | null;
  
  /**
   * Notion-hosted file data
   */
  file?: FileHosted | null;
  
  /**
   * Uploaded file reference
   */
  file_upload?: FileUploadRef | null;
}

/**
 * Computed formula property value
 */
export interface FormulaValue {
  /**
   * Type of formula result: 'string', 'number', 'boolean', or 'date'
   */
  type?: string | null;
  
  /**
   * String result when type is 'string'
   */
  string?: string | null;
  
  /**
   * Numeric result when type is 'number'
   */
  number?: number | null;
  
  /**
   * Boolean result when type is 'boolean'
   */
  boolean?: boolean | null;
  
  /**
   * Date result when type is 'date'
   */
  date?: DateValue | null;
}

/**
 * Rollup property value containing aggregated data from a relation
 */
export interface RollupProperty {
  /**
   * Type of rollup result: 'number', 'date', 'array', etc.
   */
  type?: string | null;
  
  /**
   * Aggregation function used (e.g., 'count', 'sum', 'average', etc.)
   */
  function?: string | null;
  
  /**
   * Number result, present when type is 'number'
   */
  number?: number | null;
  
  /**
   * Date result, present when type is 'date'
   */
  date?: DateValue | null;
  
  /**
   * Array of rolled up values, present when type is 'array'
   */
  array?: any[] | null;
}

/**
 * Unique ID property value
 */
export interface UniqueIdValue {
  /**
   * The unique numeric identifier
   */
  number: number;
  
  /**
   * Optional prefix for the unique ID
   */
  prefix?: string | null;
}

/**
 * Verification state for a page
 */
export interface VerificationState {
  /**
   * Verification state: 'verified', 'unverified', etc.
   */
  state: string;
  
  /**
   * User who verified the page
   */
  verified_by?: BotOwnerUser | null;
  
  /**
   * Date of verification
   */
  date?: DateValue | null;
}

/**
 * Button property placeholder (buttons are interactive and have no stored value)
 */
export interface ButtonProperty {
  [key: string]: any;
}

/**
 * Property value for a page, with type-specific fields
 */
export interface PagePropertyValue {
  /**
   * Property identifier
   */
  id: string;
  
  /**
   * Property type (e.g., 'title', 'rich_text', 'number', 'select', etc.)
   */
  type: string;
  
  /**
   * Title content for title properties
   */
  title?: RichTextObject[] | null;
  
  /**
   * Rich text content for rich_text properties
   */
  rich_text?: RichTextObject[] | null;
  
  /**
   * Numeric value for number properties
   */
  number?: number | null;
  
  /**
   * Selected option for select properties
   */
  select?: SelectOption | null;
  
  /**
   * Selected options for multi-select properties
   */
  multi_select?: MultiSelectOption[] | null;
  
  /**
   * Date value for date properties
   */
  date?: DateValue | null;
  
  /**
   * List of users for people properties
   */
  people?: PartialUser[] | null;
  
  /**
   * List of files for file properties
   */
  files?: FileItem[] | null;
  
  /**
   * Boolean value for checkbox properties
   */
  checkbox?: boolean | null;
  
  /**
   * URL for url properties
   */
  url?: string | null;
  
  /**
   * Email address for email properties
   */
  email?: string | null;
  
  /**
   * Phone number for phone number properties
   */
  phone_number?: string | null;
  
  /**
   * Computed value for formula properties
   */
  formula?: FormulaValue | null;
  
  /**
   * Array of page references for relation properties
   */
  relation?: RelationRef[] | null;
  
  /**
   * Aggregated value for rollup properties
   */
  rollup?: RollupProperty | null;
  
  /**
   * Status option for status properties
   */
  status?: StatusOption | null;
  
  /**
   * ISO 8601 timestamp when the page was created
   */
  created_time?: string | null;
  
  /**
   * User who created the page
   */
  created_by?: PartialUser | null;
  
  /**
   * ISO 8601 timestamp when the page was last edited
   */
  last_edited_time?: string | null;
  
  /**
   * User who last edited the page
   */
  last_edited_by?: PartialUser | null;
  
  /**
   * Auto-generated unique identifier
   */
  unique_id?: UniqueIdValue | null;
  
  /**
   * Verification state of the page
   */
  verification?: VerificationState | null;
  
  /**
   * Button property (interactive, no stored value)
   */
  button?: ButtonProperty | null;
  
  /**
   * Indicates if there are more than 25 relation references
   */
  has_more?: boolean | null;
}

/**
 * Output data from inserting a row into a Notion database
 * Contains the created page object with all its properties
 */
export interface InsertRowDatabaseData {
  /**
   * Resource type identifier. Always "page"
   */
  object: string;
  
  /**
   * Unique identifier for the page in UUIDv4 format
   */
  id: string;
  
  /**
   * ISO 8601 timestamp when the page was created
   */
  created_time?: string | null;
  
  /**
   * User who created the page
   */
  created_by?: PartialUser | null;
  
  /**
   * ISO 8601 timestamp when the page was last edited
   */
  last_edited_time?: string | null;
  
  /**
   * User who last edited the page
   */
  last_edited_by?: PartialUser | null;
  
  /**
   * Whether the page is archived
   */
  archived?: boolean | null;
  
  /**
   * Whether the page is in the trash
   */
  in_trash?: boolean | null;
  
  /**
   * Whether the page is locked for editing
   */
  is_locked?: boolean | null;
  
  /**
   * Page icon, which can be an emoji or file
   */
  icon?: FileObject | EmojiObject | null;
  
  /**
   * Page cover image
   */
  cover?: FileObject | null;
  
  /**
   * Property values of the page, keyed by property name
   */
  properties?: Record<string, PagePropertyValue> | null;
  
  /**
   * Parent of the page (database, page, or workspace)
   */
  parent?: PageParent | null;
  
  /**
   * URL to the page in Notion
   */
  url?: string | null;
  
  /**
   * Public URL if the page is published to the web
   */
  public_url?: string | null;
  
  /**
   * Request ID for debugging purposes
   */
  request_id?: string | null;
  
  /**
   * Message indicating any special handling performed during execution,
   * such as automatic chunking of blocks when more than 100 were provided
   */
  composio_execution_message?: string | null;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface InsertRowDatabaseResponse {
  /**
   * Whether or not the action execution was successful
   */
  successful: boolean;
  
  /**
   * Data from the action execution
   */
  data?: InsertRowDatabaseData;
  
  /**
   * Error if any occurred during the execution of the action
   */
  error?: string | null;
}

/**
 * Inserts a new row (page) into a Notion database with specified properties and content blocks.
 * 
 * This function creates a new page in a Notion database, allowing you to set property values,
 * add content blocks, and customize the page icon and cover image. The database must be shared
 * with your Notion integration for this operation to succeed.
 * 
 * IMPORTANT: Property names must match EXACTLY as they appear in your Notion database (case-sensitive).
 * Use the NOTION_FETCH_DATA action to discover available databases and their property schemas.
 *
 * @param params - The input parameters for creating the database row
 * @param params.database_id - UUID of the target Notion database (required)
 * @param params.properties - Array of property values to set on the new page
 * @param params.child_blocks - Array of content blocks to add to the page body
 * @param params.cover - URL of an external image to use as the page cover
 * @param params.icon - Emoji character to use as the page icon
 * @returns Promise resolving to the created page object with all its properties
 * @throws Error if database_id is missing, if the database is not shared with the integration,
 *         if property names don't match the database schema, or if the tool execution fails
 *
 * @example
 * const result = await request({
 *   database_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
 *   properties: [
 *     { name: 'Task Name', type: 'title', value: 'Finalize Q3 report' },
 *     { name: 'Priority', type: 'select', value: 'High' },
 *     { name: 'Due Date', type: 'date', value: '2024-06-01T12:00:00.000-04:00' }
 *   ],
 *   child_blocks: [
 *     { block_property: 'paragraph', content: 'This is the task description' }
 *   ],
 *   icon: '📝'
 * });
 */
export async function request(params: InsertRowDatabaseParams): Promise<InsertRowDatabaseData> {
  // Validate required parameters
  if (!params.database_id) {
    throw new Error('Missing required parameter: database_id');
  }
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, InsertRowDatabaseParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_INSERT_ROW_DATABASE',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: InsertRowDatabaseResponse;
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