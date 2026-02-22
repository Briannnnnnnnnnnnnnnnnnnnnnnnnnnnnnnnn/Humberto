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
 * Input parameters for fetching a Notion database
 */
export interface FetchDatabaseParams {
  /**
   * Required. The unique identifier (UUID format, 32 hexadecimal characters with hyphens) 
   * of the Notion database whose metadata (structure, properties) is to be retrieved. 
   * IMPORTANT: This must be a DATABASE ID, not a page ID. Both use the same UUID format, 
   * so they cannot be distinguished by format alone. To obtain valid database IDs, use 
   * 'NOTION_SEARCH_NOTION_PAGE' with filter_value='database' - results will have object='database'. 
   * If you have a page ID instead, use NOTION_FETCH_ROW or other page-related actions. 
   * Database IDs can be found in: (1) search results with object='database', 
   * (2) database URLs like notion.so/{database_id}, (3) parent.database_id in page objects.
   * 
   * @example "2c843c10-7ecd-8144-8837-d577eb34cf6f"
   */
  database_id: string;
}

/**
 * External file reference
 */
interface ExternalFile {
  /**
   * External URL of the cover image
   */
  url: string;
}

/**
 * Notion-hosted file with expiring URL
 */
interface NotionFile {
  /**
   * Signed URL of the Notion-hosted file
   */
  url: string;
  /**
   * ISO 8601 timestamp when the signed URL expires
   */
  expiry_time: string;
}

/**
 * Cover image object for the database
 */
interface Cover {
  /**
   * Type of file: 'external', 'file', or 'file_upload'
   */
  type: string;
  /**
   * Present when type is 'external'
   */
  external?: ExternalFile | null;
  /**
   * Present when type is 'file' (Notion-hosted)
   */
  file?: NotionFile | null;
}

/**
 * Icon object for the database
 */
interface Icon {
  /**
   * Type of icon: 'emoji', 'external', 'file', or 'file_upload'
   */
  type: string;
  /**
   * Emoji character when type is 'emoji'
   */
  emoji?: string | null;
}

/**
 * Partial user object returned by Notion API
 */
interface PartialUser {
  /**
   * Always 'user'. Identifies this as a user object
   */
  object: string;
  /**
   * Unique identifier (UUID) of the user
   */
  id: string;
}

/**
 * Link object for text content
 */
interface Link {
  /**
   * URL of the link
   */
  url: string;
}

/**
 * Text content object for rich text
 */
interface TextContent {
  /**
   * The actual text content
   */
  content: string;
  /**
   * Link object with 'url' field, or null
   */
  link?: Link | null;
}

/**
 * Styling properties for the text
 */
interface Annotations {
  /**
   * Whether the text is bold
   */
  bold: boolean;
  /**
   * Whether the text is italicized
   */
  italic: boolean;
  /**
   * Whether the text has strikethrough
   */
  strikethrough: boolean;
  /**
   * Whether the text is underlined
   */
  underline: boolean;
  /**
   * Whether the text is formatted as code
   */
  code: boolean;
  /**
   * Color of the text (e.g., 'default', 'blue', 'green_background')
   */
  color: string;
}

/**
 * Rich text object for database title and description
 */
interface RichTextObject {
  /**
   * Type of rich text: 'text', 'mention', or 'equation'
   */
  type: string;
  /**
   * Styling properties for the text
   */
  annotations: Annotations;
  /**
   * Plain text representation without formatting
   */
  plain_text: string;
  /**
   * URL if the text is a link, or null
   */
  href?: string | null;
  /**
   * Present when type is 'text'
   */
  text?: TextContent | null;
}

/**
 * Parent location of the database (page, workspace, or block)
 */
interface Parent {
  /**
   * Type of parent: 'page_id', 'workspace', 'block_id', 'database_id', or 'data_source_id'
   */
  type: string;
  /**
   * UUID of the parent page when type is 'page_id'
   */
  page_id?: string | null;
  /**
   * Always true when type is 'workspace'
   */
  workspace?: boolean | null;
  /**
   * UUID of the parent block when type is 'block_id'
   */
  block_id?: string | null;
}

/**
 * Child data source object
 */
interface DataSource {
  /**
   * Unique identifier (UUID) of the data source
   */
  id: string;
  /**
   * Display name of the data source
   */
  name: string;
}

/**
 * Empty configuration object for property types that don't have additional settings
 */
interface EmptyPropertyConfig {
  [key: string]: any;
}

/**
 * Option for select and multi-select properties
 */
interface SelectOption {
  /**
   * Unique identifier for the option (UUID format)
   */
  id: string;
  /**
   * Display name of the option
   */
  name: string;
  /**
   * Option color: 'default', 'gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'
   */
  color: string;
  /**
   * Optional description of the option
   */
  description?: string | null;
}

/**
 * Configuration for select property type
 */
interface SelectConfig {
  /**
   * Array of select option objects
   */
  options?: SelectOption[];
}

/**
 * Configuration for number property type
 */
interface NumberConfig {
  /**
   * Number format: 'number', 'number_with_commas', 'percent', 'dollar', 'euro', 'pound', 'yen', etc.
   */
  format: string;
}

/**
 * Configuration for formula property type
 */
interface FormulaConfig {
  /**
   * The formula expression used to compute property values
   */
  expression: string;
}

/**
 * Empty configuration for single direction relations
 */
interface SinglePropertyConfig {
  [key: string]: any;
}

/**
 * Configuration for bidirectional relation properties
 */
interface DualPropertyConfig {
  /**
   * Name of the synced property in the related database
   */
  synced_property_name?: string | null;
  /**
   * ID of the synced property in the related database
   */
  synced_property_id?: string | null;
  [key: string]: any;
}

/**
 * Configuration for relation property type
 */
interface RelationConfig {
  /**
   * UUID of the related database (API version 2022-06-28)
   */
  database_id?: string | null;
  /**
   * UUID of the related data source (API version 2025-09-03)
   */
  data_source_id?: string | null;
  /**
   * Relation type: 'single_property' or 'dual_property'
   */
  type?: string | null;
  /**
   * Empty object for single direction relations
   */
  single_property?: SinglePropertyConfig | null;
  /**
   * Configuration for bidirectional relations with synced_property_name and synced_property_id
   */
  dual_property?: DualPropertyConfig | null;
}

/**
 * Configuration for rollup property type
 */
interface RollupConfig {
  /**
   * Rollup function: 'count', 'count_values', 'empty', 'not_empty', 'unique', 'show_unique', 
   * 'percent_empty', 'percent_not_empty', 'sum', 'average', 'median', 'min', 'max', 'range', 
   * 'earliest_date', 'latest_date', 'date_range', 'checked', 'unchecked', 'percent_checked', 
   * 'percent_unchecked', 'show_original'
   */
  function: string;
  /**
   * Name of the relation property to use
   */
  relation_property_name?: string | null;
  /**
   * ID of the relation property
   */
  relation_property_id?: string | null;
  /**
   * Name of the property to rollup from the related database
   */
  rollup_property_name?: string | null;
  /**
   * ID of the property to rollup
   */
  rollup_property_id?: string | null;
}

/**
 * Status group for grouping status options
 */
interface StatusGroup {
  /**
   * Unique identifier for the group
   */
  id: string;
  /**
   * Display name of the group
   */
  name: string;
  /**
   * Group color
   */
  color: string;
  /**
   * Array of option IDs belonging to this group
   */
  option_ids?: string[];
}

/**
 * Configuration for status property type
 */
interface StatusConfig {
  /**
   * Array of status option objects
   */
  options?: SelectOption[];
  /**
   * Array of status group objects
   */
  groups?: StatusGroup[];
}

/**
 * Configuration for unique_id property type
 */
interface UniqueIdConfig {
  /**
   * Optional common prefix for unique IDs in this database
   */
  prefix?: string | null;
}

/**
 * Schema definition for a single database property/column
 */
interface DatabasePropertySchema {
  /**
   * Unique identifier for the property (short random string)
   */
  id: string;
  /**
   * Display name of the property in Notion UI
   */
  name: string;
  /**
   * Property type: 'title', 'rich_text', 'number', 'select', 'multi_select', 'date', 'people', 
   * 'files', 'checkbox', 'url', 'email', 'phone_number', 'formula', 'relation', 'rollup', 
   * 'created_time', 'created_by', 'last_edited_time', 'last_edited_by', 'status', 'unique_id', 
   * 'verification', 'button'
   */
  type: string;
  /**
   * Optional description of the property
   */
  description?: string | null;
  /**
   * Empty object for title type properties
   */
  title?: EmptyPropertyConfig | null;
  /**
   * Empty object for rich_text type properties
   */
  rich_text?: EmptyPropertyConfig | null;
  /**
   * Number configuration with format
   */
  number?: NumberConfig | null;
  /**
   * Select configuration with options
   */
  select?: SelectConfig | null;
  /**
   * Multi-select configuration with options
   */
  multi_select?: SelectConfig | null;
  /**
   * Empty object for date type properties
   */
  date?: EmptyPropertyConfig | null;
  /**
   * Empty object for people type properties
   */
  people?: EmptyPropertyConfig | null;
  /**
   * Empty object for files type properties
   */
  files?: EmptyPropertyConfig | null;
  /**
   * Empty object for checkbox type properties
   */
  checkbox?: EmptyPropertyConfig | null;
  /**
   * Empty object for url type properties
   */
  url?: EmptyPropertyConfig | null;
  /**
   * Empty object for email type properties
   */
  email?: EmptyPropertyConfig | null;
  /**
   * Empty object for phone_number type properties
   */
  phone_number?: EmptyPropertyConfig | null;
  /**
   * Formula configuration with expression
   */
  formula?: FormulaConfig | null;
  /**
   * Relation configuration with database/data_source reference
   */
  relation?: RelationConfig | null;
  /**
   * Rollup configuration with function
   */
  rollup?: RollupConfig | null;
  /**
   * Empty object for created_time type properties
   */
  created_time?: EmptyPropertyConfig | null;
  /**
   * Empty object for created_by type properties
   */
  created_by?: EmptyPropertyConfig | null;
  /**
   * Empty object for last_edited_time type properties
   */
  last_edited_time?: EmptyPropertyConfig | null;
  /**
   * Empty object for last_edited_by type properties
   */
  last_edited_by?: EmptyPropertyConfig | null;
  /**
   * Status configuration with options and groups
   */
  status?: StatusConfig | null;
  /**
   * Unique ID configuration
   */
  unique_id?: UniqueIdConfig | null;
  /**
   * Empty object for verification type properties
   */
  verification?: EmptyPropertyConfig | null;
  /**
   * Empty object for button type properties
   */
  button?: EmptyPropertyConfig | null;
}

/**
 * Output data containing the Notion database metadata
 */
export interface NotionDatabaseData {
  /**
   * Always 'database'. Identifies this as a database object
   */
  object: string;
  /**
   * Unique identifier for the database in UUID format (36 characters)
   */
  id: string;
  /**
   * ISO 8601 timestamp when the database was created
   */
  created_time: string;
  /**
   * ISO 8601 timestamp when the database was last edited
   */
  last_edited_time: string;
  /**
   * Array of rich text objects representing the database name/title
   */
  title: RichTextObject[];
  /**
   * Parent location of the database (page, workspace, or block)
   */
  parent: Parent;
  /**
   * The URL of the database in the Notion workspace
   */
  url: string;
  /**
   * Whether the database has been moved to the trash
   */
  in_trash: boolean;
  /**
   * Whether the database is displayed as an inline block (true) or full-page database (false)
   */
  is_inline: boolean;
  /**
   * Whether the database has been archived. Not present in API version 2025-09-03
   */
  archived?: boolean | null;
  /**
   * Cover image for the database. File object or null
   */
  cover?: Cover | null;
  /**
   * Partial user object identifying who created the database. Not present in API version 2025-09-03
   */
  created_by?: PartialUser | null;
  /**
   * Array of child data source objects. For single-source databases, this contains one entry. 
   * Use the data source ID with /v1/data_sources APIs to query database contents or retrieve 
   * schema properties. Present in API version 2025-09-03
   */
  data_sources?: DataSource[] | null;
  /**
   * Array of rich text objects representing the database description
   */
  description?: RichTextObject[] | null;
  /**
   * Icon for the database. Can be emoji or file object, or null
   */
  icon?: Icon | null;
  /**
   * Whether the database is locked for editing. Present in API version 2025-09-03
   */
  is_locked?: boolean | null;
  /**
   * Partial user object identifying who last edited the database. Not present in API version 2025-09-03
   */
  last_edited_by?: PartialUser | null;
  /**
   * Database schema as a map from property name to property schema object. Each property defines 
   * a column in the database with its type and configuration (e.g., select options, formula expression). 
   * Present in API version 2022-06-28
   */
  properties?: Record<string, DatabasePropertySchema> | null;
  /**
   * The publicly shared URL of the database if it has been published to the web, or null
   */
  public_url?: string | null;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface FetchDatabaseResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;
  /**
   * Data from the action execution
   */
  data?: NotionDatabaseData;
  /**
   * Error if any occurred during the execution of the action
   */
  error?: string | null;
}

/**
 * Fetches metadata and schema information for a Notion database.
 * 
 * This function retrieves the complete structure of a Notion database including its properties,
 * title, description, icon, cover, parent information, and schema definition. The database schema
 * contains all property definitions (columns) with their types and configurations.
 *
 * @param params - The input parameters containing the database_id
 * @returns Promise resolving to the database metadata and schema
 * @throws Error if database_id is missing or if the tool execution fails
 *
 * @example
 * const database = await request({ database_id: '2c843c10-7ecd-8144-8837-d577eb34cf6f' });
 * console.log(database.title[0].plain_text); // Database name
 * console.log(database.properties); // Database schema
 */
export async function request(params: FetchDatabaseParams): Promise<NotionDatabaseData> {
  // Validate required parameters
  if (!params.database_id) {
    throw new Error('Missing required parameter: database_id');
  }

  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, FetchDatabaseParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_FETCH_DATABASE',
    params
  );

  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }

  let toolData: FetchDatabaseResponse;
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