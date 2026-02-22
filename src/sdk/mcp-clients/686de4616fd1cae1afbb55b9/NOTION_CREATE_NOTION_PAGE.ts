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
 * Input parameters for creating a new Notion page
 */
export interface CreateNotionPageParams {
  /**
   * CRITICAL: Must be either: 1) A valid Notion UUID in dashed format (8-4-4-4-12 hex characters like '59833787-2cf9-4fdf-8782-e53db20768a5') or dashless format (32 hex characters like '598337872cf94fdf8782e53db20768a5') of an existing Notion page or database. 2) The exact title of an existing page/database (less reliable - UUID strongly preferred). IMPORTANT: Always use search_pages or list_databases actions FIRST to obtain valid parent IDs. Common errors: Using malformed UUIDs, non-existent IDs, or IDs from different workspaces. Note: Root-level pages cannot be created - you must specify a parent. Also accepts 'parent_page_id' as an alias.
   * @example "59833787-2cf9-4fdf-8782-e53db20768a5"
   * @example "598337872cf94fdf8782e53db20768a5"
   * @example "My Project Database"
   */
  parent_id: string;

  /**
   * The title of the new page to be created. If an icon emoji is provided and the title starts with the same emoji, it will be automatically removed from the title to avoid duplication.
   * @example "My new report"
   * @example "Project Plan Q3"
   */
  title: string;

  /**
   * The URL of an image to be used as the cover for the new page. The URL must be publicly accessible.
   * @example "https://www.example.com/images/cover.png"
   */
  cover?: string | null;

  /**
   * An emoji to be used as the icon for the new page. Must be a single emoji character. If the title starts with this emoji, it will be stripped from the title text to prevent duplication.
   * @example "😻"
   * @example "🤔"
   * @example "📄"
   */
  icon?: string | null;
}

/**
 * External file object
 */
export interface ExternalFile {
  /**
   * External URL of the file.
   */
  url: string;
}

/**
 * Notion-hosted file object
 */
export interface NotionHostedFile {
  /**
   * Authenticated URL to access the file (valid for 1 hour).
   */
  url: string;

  /**
   * ISO 8601 datetime when the URL expires.
   */
  expiry_time: string;
}

/**
 * API-uploaded file object
 */
export interface FileUpload {
  /**
   * UUID of the completed file upload.
   */
  id: string;
}

/**
 * Page cover image as a file object
 */
export interface Cover {
  /**
   * Type of cover: 'external', 'file', or 'file_upload'.
   */
  type: string;

  /**
   * External file object when type is 'external'.
   */
  external?: ExternalFile | null;

  /**
   * Notion-hosted file object when type is 'file'.
   */
  file?: NotionHostedFile | null;

  /**
   * API-uploaded file object when type is 'file_upload'.
   */
  file_upload?: FileUpload | null;
}

/**
 * Custom emoji object
 */
export interface CustomEmoji {
  /**
   * Unique identifier for the custom emoji.
   */
  id: string;

  /**
   * Display name of the custom emoji.
   */
  name: string;

  /**
   * URL of the custom emoji image.
   */
  url: string;
}

/**
 * Page icon, can be an emoji or file object
 */
export interface Icon {
  /**
   * Type of icon: 'emoji', 'custom_emoji', 'external', 'file', or 'file_upload'.
   */
  type: string;

  /**
   * Emoji character when type is 'emoji'.
   */
  emoji?: string | null;

  /**
   * Custom emoji object when type is 'custom_emoji'.
   */
  custom_emoji?: CustomEmoji | null;

  /**
   * External file object when type is 'external'.
   */
  external?: ExternalFile | null;

  /**
   * Notion-hosted file object when type is 'file'.
   */
  file?: NotionHostedFile | null;

  /**
   * API-uploaded file object when type is 'file_upload'.
   */
  file_upload?: FileUpload | null;
}

/**
 * User object representing who created or edited the page
 */
export interface User {
  /**
   * Always 'user'.
   */
  object: string;

  /**
   * Unique identifier for the user.
   */
  id: string;
}

/**
 * Parent is a database
 */
export interface DatabaseParent {
  /**
   * Type of parent.
   */
  type: "database_id";

  /**
   * UUID of the parent database.
   */
  database_id: string;
}

/**
 * Parent is a data source
 */
export interface DataSourceParent {
  /**
   * Type of parent.
   */
  type: "data_source_id";

  /**
   * UUID of the parent data source.
   */
  data_source_id: string;

  /**
   * UUID of the parent database.
   */
  database_id: string;
}

/**
 * Parent is a page
 */
export interface PageParent {
  /**
   * Type of parent.
   */
  type: "page_id";

  /**
   * UUID of the parent page.
   */
  page_id: string;
}

/**
 * Parent is workspace (top-level page)
 */
export interface WorkspaceParent {
  /**
   * Type of parent.
   */
  type: "workspace";

  /**
   * Always true, indicating a top-level page.
   */
  workspace: boolean;
}

/**
 * Parent is a block
 */
export interface BlockParent {
  /**
   * Type of parent.
   */
  type: "block_id";

  /**
   * UUID of the parent block.
   */
  block_id: string;
}

/**
 * Information about the page's parent
 */
export type Parent = DatabaseParent | DataSourceParent | PageParent | WorkspaceParent | BlockParent;

/**
 * Date value object for date properties
 */
export interface DateValue {
  /**
   * Start date in ISO 8601 format.
   */
  start: string;

  /**
   * End date for date ranges in ISO 8601 format, or null.
   */
  end?: string | null;

  /**
   * Time zone for the date, or null.
   */
  time_zone?: string | null;
}

/**
 * Select option object
 */
export interface SelectOption {
  /**
   * Unique identifier for the select option.
   */
  id: string;

  /**
   * Name of the select option.
   */
  name: string;

  /**
   * Color of the select option.
   */
  color: "blue" | "brown" | "default" | "gray" | "green" | "orange" | "pink" | "purple" | "red" | "yellow";
}

/**
 * Status option object
 */
export interface StatusOption {
  /**
   * Unique identifier for the status option.
   */
  id: string;

  /**
   * Name of the status option.
   */
  name: string;

  /**
   * Color of the status option.
   */
  color: "blue" | "brown" | "default" | "gray" | "green" | "orange" | "pink" | "purple" | "red" | "yellow";
}

/**
 * Relation item object
 */
export interface RelationItem {
  /**
   * ID of the related page (UUID).
   */
  id: string;
}

/**
 * Styling annotations
 */
export interface RichTextAnnotations {
  /**
   * Whether text is bold.
   */
  bold: boolean;

  /**
   * Whether text is italic.
   */
  italic: boolean;

  /**
   * Whether text has strikethrough.
   */
  strikethrough: boolean;

  /**
   * Whether text is underlined.
   */
  underline: boolean;

  /**
   * Whether text is code styled.
   */
  code: boolean;

  /**
   * Color of the text.
   */
  color: "blue" | "blue_background" | "brown" | "brown_background" | "default" | "gray" | "gray_background" | "green" | "green_background" | "orange" | "orange_background" | "pink" | "pink_background" | "purple" | "purple_background" | "red" | "red_background" | "yellow" | "yellow_background";
}

/**
 * Text content object
 */
export interface TextContent {
  /**
   * The plain text content.
   */
  content: string;

  /**
   * Link object if text is a link.
   */
  link?: Record<string, string> | null;
}

/**
 * Rich text object
 */
export interface RichTextObject {
  /**
   * Type of rich text object.
   */
  type: "text" | "mention" | "equation";

  /**
   * Styling annotations.
   */
  annotations: RichTextAnnotations;

  /**
   * Plain text content.
   */
  plain_text: string;

  /**
   * URL if the text is a link.
   */
  href?: string | null;

  /**
   * Text content when type is 'text'.
   */
  text?: TextContent | null;

  /**
   * Mention object when type is 'mention'.
   */
  mention?: Record<string, any> | null;

  /**
   * Equation object when type is 'equation'.
   */
  equation?: Record<string, string> | null;
}

/**
 * External file property item
 */
export interface FilePropertyExternal {
  /**
   * Name of the file.
   */
  name: string;

  /**
   * Type of file.
   */
  type: "external";

  /**
   * External file details.
   */
  external: ExternalFile;
}

/**
 * Notion-hosted file property item
 */
export interface FilePropertyFile {
  /**
   * Name of the file.
   */
  name: string;

  /**
   * Type of file.
   */
  type: "file";

  /**
   * Notion-hosted file details.
   */
  file: NotionHostedFile;
}

/**
 * API-uploaded file property item
 */
export interface FilePropertyFileUpload {
  /**
   * Name of the file.
   */
  name: string;

  /**
   * Type of file.
   */
  type: "file_upload";

  /**
   * File upload details.
   */
  file_upload: FileUpload;
}

/**
 * Formula value object
 */
export interface FormulaValue {
  /**
   * Type of the formula result.
   */
  type: "string" | "number" | "boolean" | "date";

  /**
   * String result when type is 'string'.
   */
  string?: string | null;

  /**
   * Number result when type is 'number'.
   */
  number?: number | null;

  /**
   * Boolean result when type is 'boolean'.
   */
  boolean?: boolean | null;

  /**
   * Date result when type is 'date'.
   */
  date?: DateValue | null;
}

/**
 * Rollup value object
 */
export interface RollupValue {
  /**
   * Type of the rollup result.
   */
  type: "number" | "date" | "array" | "incomplete" | "unsupported";

  /**
   * Aggregation function used (e.g., 'count', 'sum', 'average', 'min', 'max').
   */
  function: string;

  /**
   * Number result when type is 'number'.
   */
  number?: number | null;

  /**
   * Date result when type is 'date'.
   */
  date?: DateValue | null;

  /**
   * Array of property items when type is 'array'.
   */
  array?: Array<Record<string, any>> | null;
}

/**
 * Unique ID value object
 */
export interface UniqueIdValue {
  /**
   * Auto-incrementing integer value.
   */
  number: number;

  /**
   * Optional prefix for the unique ID.
   */
  prefix?: string | null;
}

/**
 * Verification value object
 */
export interface VerificationValue {
  /**
   * Verification state.
   */
  state: "verified" | "unverified";

  /**
   * Date of verification.
   */
  date?: DateValue | null;

  /**
   * User who verified the page.
   */
  verified_by?: User | null;
}

/**
 * Page property value object with strongly-typed fields for each property type
 */
export interface PagePropertyValue {
  /**
   * Identifier for the property (UUID or short URL-encoded ID).
   */
  id: string;

  /**
   * Type of the property.
   */
  type: "checkbox" | "created_by" | "created_time" | "date" | "email" | "files" | "formula" | "last_edited_by" | "last_edited_time" | "multi_select" | "number" | "people" | "phone_number" | "relation" | "rollup" | "rich_text" | "select" | "status" | "title" | "url" | "unique_id" | "verification";

  /**
   * Checkbox value when type is 'checkbox'.
   */
  checkbox?: boolean | null;

  /**
   * User who created the page when type is 'created_by'.
   */
  created_by?: User | null;

  /**
   * Creation time in ISO 8601 format when type is 'created_time'.
   */
  created_time?: string | null;

  /**
   * Date value when type is 'date'.
   */
  date?: DateValue | null;

  /**
   * Email address when type is 'email'.
   */
  email?: string | null;

  /**
   * List of file objects when type is 'files'.
   */
  files?: Array<FilePropertyExternal | FilePropertyFile | FilePropertyFileUpload> | null;

  /**
   * Formula result when type is 'formula'.
   */
  formula?: FormulaValue | null;

  /**
   * User who last edited the page when type is 'last_edited_by'.
   */
  last_edited_by?: User | null;

  /**
   * Last edit time in ISO 8601 format when type is 'last_edited_time'.
   */
  last_edited_time?: string | null;

  /**
   * List of selected options when type is 'multi_select'.
   */
  multi_select?: SelectOption[] | null;

  /**
   * Number value when type is 'number'.
   */
  number?: number | null;

  /**
   * List of users when type is 'people'.
   */
  people?: User[] | null;

  /**
   * Phone number when type is 'phone_number'.
   */
  phone_number?: string | null;

  /**
   * List of related page references when type is 'relation'.
   */
  relation?: RelationItem[] | null;

  /**
   * Whether there are more than 25 relations (for relation type).
   */
  has_more?: boolean | null;

  /**
   * Rollup result when type is 'rollup'.
   */
  rollup?: RollupValue | null;

  /**
   * List of rich text objects when type is 'rich_text'.
   */
  rich_text?: RichTextObject[] | null;

  /**
   * Selected option when type is 'select'.
   */
  select?: SelectOption | null;

  /**
   * Status option when type is 'status'.
   */
  status?: StatusOption | null;

  /**
   * List of rich text objects when type is 'title'.
   */
  title?: RichTextObject[] | null;

  /**
   * URL when type is 'url'.
   */
  url?: string | null;

  /**
   * Unique ID value when type is 'unique_id'.
   */
  unique_id?: UniqueIdValue | null;

  /**
   * Verification state when type is 'verification'.
   */
  verification?: VerificationValue | null;
}

/**
 * Data from the action execution - the created Notion page
 */
export interface CreateNotionPageData {
  /**
   * Always 'page'.
   */
  object: string;

  /**
   * Unique identifier for the page in UUIDv4 format.
   */
  id: string;

  /**
   * Date and time when this page was created, formatted as an ISO 8601 datetime string.
   */
  created_time: string;

  /**
   * User object representing who created the page.
   */
  created_by: User;

  /**
   * Date and time when this page was last edited, formatted as an ISO 8601 datetime string.
   */
  last_edited_time: string;

  /**
   * User object representing who last edited the page.
   */
  last_edited_by: User;

  /**
   * Whether the page is archived.
   */
  archived: boolean;

  /**
   * Whether the page is in the trash.
   */
  in_trash: boolean;

  /**
   * Information about the page's parent.
   */
  parent: Parent;

  /**
   * Property values of the page. Keys are property names, values are property value objects with id, type, and type-specific data.
   */
  properties: Record<string, PagePropertyValue>;

  /**
   * The URL of the Notion page.
   */
  url: string;

  /**
   * The publicly accessible URL if the page has been published to the web, otherwise null.
   */
  public_url?: string | null;

  /**
   * Page cover image as a file object.
   */
  cover?: Cover | null;

  /**
   * Page icon, can be an emoji or file object.
   */
  icon?: Icon | null;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface CreateNotionPageResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;

  /**
   * Data from the action execution
   */
  data: CreateNotionPageData;

  /**
   * Error if any occurred during the execution of the action
   */
  error?: string | null;
}

/**
 * Creates a new page in Notion with the specified title and parent.
 * 
 * This function creates a new Notion page under a specified parent (page or database).
 * You can optionally add a cover image and an icon emoji to the page. If the title
 * starts with the same emoji as the icon, it will be automatically stripped to avoid duplication.
 *
 * @param params - The input parameters for creating the Notion page
 * @returns Promise resolving to the created Notion page data
 * @throws Error if required parameters are missing or if the tool execution fails
 *
 * @example
 * const result = await request({
 *   parent_id: '59833787-2cf9-4fdf-8782-e53db20768a5',
 *   title: 'My New Project Plan',
 *   icon: '📋',
 *   cover: 'https://example.com/cover.jpg'
 * });
 */
export async function request(params: CreateNotionPageParams): Promise<CreateNotionPageData> {
  // Validate required parameters
  if (!params.parent_id) {
    throw new Error('Missing required parameter: parent_id');
  }
  
  if (!params.title) {
    throw new Error('Missing required parameter: title');
  }
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, CreateNotionPageParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_CREATE_NOTION_PAGE',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: CreateNotionPageResponse;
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