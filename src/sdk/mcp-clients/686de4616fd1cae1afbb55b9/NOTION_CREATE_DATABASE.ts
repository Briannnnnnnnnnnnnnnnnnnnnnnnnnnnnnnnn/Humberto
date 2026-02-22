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
 * Property schema definition for database columns
 */
export interface PropertySchema {
  /**
   * Name of the property
   */
  name: string;
  
  /**
   * The type of the property, which determines the kind of data it will store.
   * Valid types: 'title', 'rich_text', 'number', 'select', 'multi_select', 'date', 
   * 'people', 'files', 'checkbox', 'url', 'email', 'phone_number', 'formula', 
   * 'relation', 'rollup', 'status', 'created_time', 'created_by', 'last_edited_time'
   */
  type: 'title' | 'rich_text' | 'number' | 'select' | 'multi_select' | 'date' | 'people' | 'files' | 'checkbox' | 'url' | 'email' | 'phone_number' | 'formula' | 'relation' | 'rollup' | 'status' | 'created_time' | 'created_by' | 'last_edited_time';
  
  /**
   * UUID of the database to relate to. Required when type is 'relation'.
   * Must be a valid UUID format (32 hex characters, with or without hyphens).
   * Placeholder values like 'PLACEHOLDER_PROJECT' are not allowed.
   */
  database_id?: string;
  
  /**
   * Relationship type, either 'single_property' or 'dual_property'.
   * @default "single_property"
   */
  relation_type?: string;
}

/**
 * Input parameters for creating a Notion database
 */
export interface CreateDatabaseParams {
  /**
   * **CRITICAL: MUST BE A PAGE ID, NOT A DATABASE ID.**
   * Databases can only be created as children of pages, not as children of other databases.
   * Using a database ID will result in an API error: 'Can't create databases parented by a database.'
   * 
   * HOW TO IDENTIFY PAGE vs DATABASE: Use NOTION_SEARCH_NOTION_PAGE with filter_value='page' 
   * to find pages (object='page') - only these IDs can be used here. Database IDs (object='database') 
   * are NOT valid as parent_id for this action.
   * 
   * FORMAT: Valid 32-character UUID with hyphens (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx) 
   * or without hyphens (32 alphanumeric characters).
   * 
   * The page must be shared with your integration, otherwise you'll receive a 404 error.
   * 
   * @example "a1b2c3d4-e5f6-7890-1234-567890abcdef"
   * @example "278f3c83adc5819bbd39e2fae4411d97"
   */
  parent_id: string;
  
  /**
   * The desired title for the new database.
   * This text will be automatically converted into Notion's rich text format when the database is created.
   * 
   * @example "Project Roadmap"
   * @example "Q3 Content Calendar"
   */
  title: string;
  
  /**
   * Optional list defining the schema (columns) for the new database.
   * Each item is an object with 'name' and 'type'.
   * 
   * If not provided, Notion creates a default database with a single 'Name' column of type 'title'.
   * When provided, the list must include at least one property of type 'title'.
   * 
   * Common supported property types include: 'title', 'rich_text', 'number', 'select', 
   * 'multi_select', 'status', 'date', 'people', 'files', 'checkbox', 'url', 'email', 'phone_number'.
   * 
   * Other types like 'formula', 'relation', 'rollup', 'created_time', 'created_by', 
   * 'last_edited_time', 'last_edited_by' might also be supported.
   * 
   * IMPORTANT: For 'relation' type properties, you MUST also provide the 'database_id' field 
   * with the UUID of the related database. The related database must be shared with your integration.
   * 
   * @example [{"name": "Task Name", "type": "title"}, {"name": "Due Date", "type": "date"}]
   * @example [{"name": "Feature", "type": "title"}, {"name": "Status", "type": "select"}, {"name": "Assignee", "type": "people"}, {"name": "Details", "type": "rich_text"}]
   */
  properties?: PropertySchema[];
}

/**
 * Rich text object representing formatted text
 */
export interface RichText {
  /**
   * Type of rich text object: 'text', 'mention', or 'equation'
   */
  type: string;
  
  /**
   * Styling information for the text
   */
  annotations: {
    /**
     * Whether the text is bold
     */
    bold: boolean;
    
    /**
     * Whether the text is italic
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
     * Color of the text (e.g., 'default', 'blue', 'red', etc.)
     */
    color: string;
  };
  
  /**
   * Plain text representation without formatting
   */
  plain_text: string;
  
  /**
   * URL for links or null if no link
   */
  href?: string | null;
  
  /**
   * Text content object for rich text
   */
  text?: {
    /**
     * The text content
     */
    content: string;
    
    /**
     * Link object for rich text
     */
    link?: {
      /**
       * URL of the link
       */
      url: string;
    } | null;
  };
}

/**
 * Partial Notion user object
 */
export interface PartialUser {
  /**
   * Always "user"
   */
  object: string;
  
  /**
   * Unique identifier for the user (UUID format)
   */
  id: string;
}

/**
 * Parent location of the database
 */
export interface Parent {
  /**
   * Parent type: 'page_id', 'workspace', or 'block_id'
   */
  type: string;
  
  /**
   * UUID of the parent page (present when type is 'page_id')
   */
  page_id?: string;
  
  /**
   * Always true when type is 'workspace'
   */
  workspace?: boolean;
  
  /**
   * UUID of the parent block (present when type is 'block_id')
   */
  block_id?: string;
}

/**
 * Database icon (emoji or file object)
 */
export interface Icon {
  /**
   * Icon type: 'emoji', 'custom_emoji', 'external', or 'file'
   */
  type: string;
  
  /**
   * Emoji character (present when type is 'emoji')
   */
  emoji?: string;
  
  /**
   * Custom emoji details
   */
  custom_emoji?: {
    /**
     * Unique identifier for the custom emoji
     */
    id: string;
    
    /**
     * Display name of the custom emoji
     */
    name: string;
    
    /**
     * HTTPS URL to the custom emoji image
     */
    url: string;
  };
  
  /**
   * External file URL
   */
  external?: {
    /**
     * URL of the externally hosted file
     */
    url: string;
  };
  
  /**
   * Notion-hosted file
   */
  file?: {
    /**
     * Authenticated URL to the file (valid for one hour)
     */
    url: string;
    
    /**
     * ISO 8601 timestamp when the URL expires
     */
    expiry_time: string;
  };
}

/**
 * Database cover image
 */
export interface Cover {
  /**
   * Cover type: 'external' or 'file'
   */
  type: string;
  
  /**
   * External file URL
   */
  external?: {
    /**
     * URL of the externally hosted file
     */
    url: string;
  };
  
  /**
   * Notion-hosted file
   */
  file?: {
    /**
     * Authenticated URL to the file (valid for one hour)
     */
    url: string;
    
    /**
     * ISO 8601 timestamp when the URL expires
     */
    expiry_time: string;
  };
}

/**
 * Select option for select and multi-select properties
 */
export interface SelectOption {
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
 * Status group for grouping status options
 */
export interface StatusGroup {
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
 * Schema definition for a single database property/column
 */
export interface DatabasePropertySchema {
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
  title?: Record<string, any> | null;
  
  /**
   * Empty object for rich_text type properties
   */
  rich_text?: Record<string, any> | null;
  
  /**
   * Number configuration with format
   */
  number?: {
    /**
     * Number format: 'number', 'number_with_commas', 'percent', 'dollar', 'euro', 'pound', 'yen', etc.
     */
    format: string;
  } | null;
  
  /**
   * Select configuration with options
   */
  select?: {
    /**
     * Array of select option objects
     */
    options?: SelectOption[];
  } | null;
  
  /**
   * Multi-select configuration with options
   */
  multi_select?: {
    /**
     * Array of select option objects
     */
    options?: SelectOption[];
  } | null;
  
  /**
   * Status configuration with options and groups
   */
  status?: {
    /**
     * Array of status option objects
     */
    options?: SelectOption[];
    
    /**
     * Array of status group objects
     */
    groups?: StatusGroup[];
  } | null;
  
  /**
   * Empty object for date type properties
   */
  date?: Record<string, any> | null;
  
  /**
   * Empty object for people type properties
   */
  people?: Record<string, any> | null;
  
  /**
   * Empty object for files type properties
   */
  files?: Record<string, any> | null;
  
  /**
   * Empty object for checkbox type properties
   */
  checkbox?: Record<string, any> | null;
  
  /**
   * Empty object for url type properties
   */
  url?: Record<string, any> | null;
  
  /**
   * Empty object for email type properties
   */
  email?: Record<string, any> | null;
  
  /**
   * Empty object for phone_number type properties
   */
  phone_number?: Record<string, any> | null;
  
  /**
   * Formula configuration with expression
   */
  formula?: {
    /**
     * The formula expression used to compute property values
     */
    expression: string;
  } | null;
  
  /**
   * Relation configuration with database/data_source reference
   */
  relation?: {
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
    single_property?: Record<string, any> | null;
    
    /**
     * Configuration for bidirectional relations with synced_property_name and synced_property_id
     */
    dual_property?: {
      /**
       * Name of the synced property in the related database
       */
      synced_property_name?: string | null;
      
      /**
       * ID of the synced property in the related database
       */
      synced_property_id?: string | null;
    } | null;
  } | null;
  
  /**
   * Rollup configuration with function
   */
  rollup?: {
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
  } | null;
  
  /**
   * Empty object for created_time type properties
   */
  created_time?: Record<string, any> | null;
  
  /**
   * Empty object for created_by type properties
   */
  created_by?: Record<string, any> | null;
  
  /**
   * Empty object for last_edited_time type properties
   */
  last_edited_time?: Record<string, any> | null;
  
  /**
   * Empty object for last_edited_by type properties
   */
  last_edited_by?: Record<string, any> | null;
  
  /**
   * Unique ID configuration
   */
  unique_id?: {
    /**
     * Optional common prefix for unique IDs in this database
     */
    prefix?: string | null;
  } | null;
  
  /**
   * Empty object for verification type properties
   */
  verification?: Record<string, any> | null;
  
  /**
   * Empty object for button type properties
   */
  button?: Record<string, any> | null;
}

/**
 * Minimal data source object embedded in Database responses
 */
export interface DataSourceRef {
  /**
   * Unique identifier for the data source (UUID format)
   */
  id: string;
  
  /**
   * Name of the data source
   */
  name: string;
}

/**
 * Output data for created Notion database
 */
export interface CreateDatabaseData {
  /**
   * Always "database"
   */
  object: string;
  
  /**
   * Unique identifier for the database (UUID format)
   */
  id: string;
  
  /**
   * ISO 8601 timestamp when the database was created
   */
  created_time: string;
  
  /**
   * Partial Notion user object for created_by/last_edited_by contexts
   */
  created_by?: PartialUser;
  
  /**
   * ISO 8601 timestamp when the database was last edited
   */
  last_edited_time: string;
  
  /**
   * Partial Notion user object for created_by/last_edited_by contexts
   */
  last_edited_by?: PartialUser;
  
  /**
   * Array of rich text objects representing the database title/name as it appears in Notion
   */
  title: RichText[];
  
  /**
   * Array of rich text objects representing the database description
   */
  description?: RichText[];
  
  /**
   * Database icon (emoji or file object)
   */
  icon?: Icon | null;
  
  /**
   * Database cover image (file object)
   */
  cover?: Cover | null;
  
  /**
   * Schema definition of database properties/columns.
   * Each property is keyed by its name and contains type-specific configuration including 
   * id, name, description, type, and a type-specific object with additional settings.
   */
  properties: Record<string, DatabasePropertySchema>;
  
  /**
   * Parent location of the database (page, workspace, or block)
   */
  parent: Parent;
  
  /**
   * The URL of the database in Notion
   */
  url: string;
  
  /**
   * Public web URL if the database is published to the web, otherwise null
   */
  public_url?: string | null;
  
  /**
   * Whether the database is archived
   */
  archived: boolean;
  
  /**
   * Whether the database is in the trash
   */
  in_trash: boolean;
  
  /**
   * Whether the database appears inline on the page (true) or as a full page database (false)
   */
  is_inline: boolean;
  
  /**
   * List of child data sources in the database (available in API version 2025-09-03+).
   * Each database has one or more data sources.
   */
  data_sources?: DataSourceRef[];
  
  /**
   * Unique identifier for the API request (used for debugging and support)
   */
  request_id?: string;
  
  /**
   * URL to a feedback survey (may appear in API responses)
   */
  developer_survey?: string;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface CreateDatabaseResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;
  
  /**
   * Data from the action execution
   */
  data?: CreateDatabaseData;
  
  /**
   * Error if any occurred during the execution of the action
   */
  error?: string;
}

/**
 * Creates a new database in Notion as a child of a specified page.
 * 
 * CRITICAL: The parent_id MUST be a page ID, not a database ID. Databases can only be 
 * created as children of pages. Use NOTION_SEARCH_NOTION_PAGE with filter_value='page' 
 * to find valid page IDs.
 * 
 * @param params - The input parameters for creating the database
 * @param params.parent_id - The page ID where the database will be created (MUST be a page, not a database)
 * @param params.title - The title for the new database
 * @param params.properties - Optional array of property schemas defining the database columns
 * @returns Promise resolving to the created database data
 * @throws Error if required parameters are missing or if the tool execution fails
 * 
 * @example
 * const result = await request({
 *   parent_id: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
 *   title: 'Project Roadmap',
 *   properties: [
 *     { name: 'Task Name', type: 'title' },
 *     { name: 'Due Date', type: 'date' },
 *     { name: 'Status', type: 'select' }
 *   ]
 * });
 */
export async function request(params: CreateDatabaseParams): Promise<CreateDatabaseData> {
  // Validate required parameters
  if (!params.parent_id) {
    throw new Error('Missing required parameter: parent_id');
  }
  
  if (!params.title) {
    throw new Error('Missing required parameter: title');
  }
  
  // Validate parent_id format (basic UUID validation)
  const uuidRegex = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
  if (!uuidRegex.test(params.parent_id.replace(/-/g, ''))) {
    throw new Error('Invalid parent_id format: must be a valid UUID (32 hex characters with or without hyphens)');
  }
  
  // Validate properties if provided
  if (params.properties) {
    if (!Array.isArray(params.properties)) {
      throw new Error('Invalid properties: must be an array');
    }
    
    // Check if at least one title property exists
    const hasTitleProperty = params.properties.some(prop => prop.type === 'title');
    if (params.properties.length > 0 && !hasTitleProperty) {
      throw new Error('Properties must include at least one property of type "title"');
    }
    
    // Validate relation properties have database_id
    for (const prop of params.properties) {
      if (prop.type === 'relation' && !prop.database_id) {
        throw new Error(`Relation property "${prop.name}" must include database_id field`);
      }
    }
  }
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, CreateDatabaseParams>(
    '686de4616fd1cae1afbb55b9',
    'NOTION_CREATE_DATABASE',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: CreateDatabaseResponse;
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