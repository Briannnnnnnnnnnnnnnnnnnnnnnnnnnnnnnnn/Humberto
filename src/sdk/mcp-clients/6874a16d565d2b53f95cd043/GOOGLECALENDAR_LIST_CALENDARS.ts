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
 * Input parameters for listing Google calendars
 */
export interface ListCalendarsParams {
  /**
   * Maximum number of calendars to return per page. Max 250.
   * @default 10
   * @example 25
   * @example 100
   */
  max_results?: number;

  /**
   * Minimum access role for calendars returned. Valid values are 'freeBusyReader', 'owner', 'reader', 'writer'.
   * @example "reader"
   * @example "owner"
   */
  min_access_role?: string;

  /**
   * Token for the page of results to return, from a previous response.
   * @example " nextPageToken123"
   */
  page_token?: string;

  /**
   * Include deleted calendars in the result.
   * @default false
   */
  show_deleted?: boolean;

  /**
   * Include calendars not typically shown in the UI.
   * @default false
   */
  show_hidden?: boolean;

  /**
   * Sync token from a previous list request to get only changed entries; showDeleted, showHidden, and pageToken are ignored if provided.
   * @example "syncToken123"
   */
  sync_token?: string;
}

/**
 * Calendar entry object with details
 */
export interface CalendarEntry {
  [key: string]: any;
}

/**
 * Output data containing the list of calendars
 */
export interface ListCalendarsData {
  /**
   * List of calendar entries, each a dictionary with calendar details.
   */
  calendars: CalendarEntry[];
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface ListCalendarsResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;

  /**
   * Data from the action execution
   */
  data?: ListCalendarsData;

  /**
   * Error if any occurred during the execution of the action
   */
  error?: string;
}

/**
 * Lists calendars from Google Calendar.
 * 
 * Retrieves a list of calendars accessible to the authenticated user with optional filtering
 * by access role, pagination support, and options to include deleted or hidden calendars.
 *
 * @param params - The input parameters for listing calendars
 * @returns Promise resolving to the list of calendars data
 * @throws Error if the tool execution fails or returns an error
 *
 * @example
 * const result = await request({ max_results: 25, min_access_role: 'reader' });
 * console.log(result.calendars);
 */
export async function request(params: ListCalendarsParams): Promise<ListCalendarsData> {
  // No required parameters to validate based on inputSchema
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, ListCalendarsParams>(
    '6874a16d565d2b53f95cd043',
    'GOOGLECALENDAR_LIST_CALENDARS',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: ListCalendarsResponse;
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