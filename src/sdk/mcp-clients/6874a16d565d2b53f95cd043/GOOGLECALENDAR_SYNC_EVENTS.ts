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
 * Input parameters for syncing Google Calendar events
 */
export interface SyncEventsParams {
  /**
   * Google Calendar identifier; 'primary' refers to the authenticated user's main calendar.
   * @default "primary"
   * @example "primary"
   * @example "your.email@example.com"
   * @example "xxxxxxxxxx@group.calendar.google.com"
   */
  calendar_id?: string;

  /**
   * Filters events by specified types (e.g., 'default', 'focusTime', 'outOfOffice', 'workingLocation'). 
   * All types returned if omitted.
   * @example ["default", "focusTime"]
   * @example ["outOfOffice"]
   */
  event_types?: string[];

  /**
   * Max events per page (max 2500); Google Calendar's default is used if unspecified.
   * @example 100
   * @example 2500
   */
  max_results?: number;

  /**
   * Token for paginating results, from a previous response's `nextPageToken`.
   * @example "RANDOM_PAGE_TOKEN_STRING"
   */
  pageToken?: string;

  /**
   * If True, expands recurring events into individual instances (excluding master event); 
   * otherwise, Google's default handling applies.
   * @example true
   * @example false
   */
  single_events?: boolean;

  /**
   * Token for incremental sync, retrieving only changes since issued. 
   * A 410 GONE response indicates an expired token, requiring a full sync.
   * @example "RANDOM_SYNC_TOKEN_STRING_FROM_PREVIOUS_CALL"
   */
  sync_token?: string;
}

/**
 * Default reminder configuration
 */
export interface DefaultReminder {
  /**
   * The method used by this reminder. One of "email" or "popup".
   */
  method?: string;

  /**
   * Number of minutes before the start of the event when the reminder should trigger.
   */
  minutes?: number;
}

/**
 * Normalized container for the list of events returned and tokens to paginate or resume incremental sync.
 */
export interface EventData {
  /**
   * List of Google Calendar event objects for this page of results (equivalent to 'items').
   */
  event_data?: Array<Record<string, any>>;

  /**
   * Token to access the next page of results. Omitted or null if no further results are available; 
   * in that case, nextSyncToken is provided.
   */
  nextPageToken?: string;

  /**
   * Token to retrieve only the entries that have changed since this result was returned. 
   * Omitted or null if further results are available; in that case, nextPageToken is provided.
   */
  nextSyncToken?: string;
}

/**
 * Output data from syncing Google Calendar events
 */
export interface SyncEventsData {
  /**
   * The user's access role for this calendar. One of "none", "freeBusyReader", "reader", "writer", "owner".
   */
  accessRole?: string;

  /**
   * The default reminders on the calendar for the authenticated user. 
   * These reminders apply to events that do not have explicit reminders.
   */
  defaultReminders?: DefaultReminder[];

  /**
   * Description of the calendar.
   */
  description?: string;

  /**
   * ETag of the collection.
   */
  etag?: string;

  /**
   * Normalized container for the list of events returned and tokens to paginate or resume incremental sync.
   */
  event_data: EventData;

  /**
   * List of events on the calendar.
   */
  items?: Array<Record<string, any>>;

  /**
   * Type of the collection resource. Always "calendar#events".
   */
  kind?: string;

  /**
   * Token used to access the next page of this result. Omitted or null if no further results are available; 
   * in that case, nextSyncToken is provided.
   */
  nextPageToken?: string;

  /**
   * Token used to retrieve only the entries that have changed since this result was returned. 
   * Omitted or null if further results are available; in that case, nextPageToken is provided.
   */
  nextSyncToken?: string;

  /**
   * Title of the calendar.
   */
  summary?: string;

  /**
   * The time zone of the calendar.
   */
  timeZone?: string;

  /**
   * The time when the calendar was last modified (as an RFC3339 timestamp).
   */
  updated?: string;
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface SyncEventsResponse {
  successful: boolean;
  data?: SyncEventsData;
  error?: string;
}

/**
 * Syncs events from a Google Calendar, supporting pagination and incremental sync.
 * 
 * This function retrieves events from a specified Google Calendar with support for:
 * - Filtering by event types (default, focusTime, outOfOffice, workingLocation)
 * - Pagination using pageToken for large result sets
 * - Incremental sync using sync_token to retrieve only changed events
 * - Expanding recurring events into individual instances
 *
 * @param params - The input parameters for syncing calendar events
 * @returns Promise resolving to the synced calendar events data with pagination/sync tokens
 * @throws Error if the tool execution fails or returns an error
 *
 * @example
 * // Sync all events from primary calendar
 * const result = await request({ calendar_id: 'primary' });
 * 
 * @example
 * // Sync with pagination
 * const result = await request({ 
 *   calendar_id: 'primary', 
 *   max_results: 100,
 *   pageToken: 'NEXT_PAGE_TOKEN_FROM_PREVIOUS_CALL'
 * });
 * 
 * @example
 * // Incremental sync to get only changes
 * const result = await request({ 
 *   calendar_id: 'primary',
 *   sync_token: 'SYNC_TOKEN_FROM_PREVIOUS_CALL'
 * });
 */
export async function request(params: SyncEventsParams): Promise<SyncEventsData> {
  // No required parameters to validate based on inputSchema
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, SyncEventsParams>(
    '6874a16d565d2b53f95cd043',
    'GOOGLECALENDAR_SYNC_EVENTS',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: SyncEventsResponse;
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