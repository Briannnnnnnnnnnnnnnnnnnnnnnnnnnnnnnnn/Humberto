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
 * Input parameters for deleting a Google Calendar event
 */
export interface DeleteEventParams {
  /**
   * Identifier of the Google Calendar (e.g., email address, specific ID, or 'primary' for the authenticated user's main calendar) from which the event will be deleted.
   * @default "primary"
   * @example "primary"
   * @example "user@example.com"
   * @example "abcsomecalendarid@group.calendar.google.com"
   */
  calendar_id?: string;

  /**
   * Unique identifier of the event to delete. For standalone events, use the base event ID (e.g., 'abc123def456'). For recurring event instances, use the instance ID format 'baseEventId_YYYYMMDDTHHMMSSZ' (e.g., 'abc123def456_20260522T093000Z') where the timestamp suffix represents the instance's original start time in UTC. Instance IDs can be obtained from the EVENTS_INSTANCES action. To delete ALL occurrences of a recurring event, use the base event ID without the timestamp suffix.
   */
  event_id: string;
}

/**
 * Response data structure for successful event deletion
 */
export interface DeleteEventData {
  /**
   * Optional convenience wrapper returned by some integrations to indicate the outcome of the delete operation. Not part of the official Google Calendar HTTP response.
   */
  response_data?: {
    /**
     * Outcome of the delete operation. 'success' indicates the event was deleted successfully.
     */
    status: 'success';
  };
}

/**
 * Internal response wrapper interface from outputSchema
 */
interface DeleteEventResponse {
  /**
   * Whether or not the action execution was successful or not
   */
  successful: boolean;

  /**
   * Data from the action execution
   */
  data?: DeleteEventData;

  /**
   * Error if any occurred during the execution of the action
   */
  error?: string;
}

/**
 * Deletes an event from a Google Calendar.
 * 
 * This function removes a specific event from the specified calendar. For standalone events,
 * provide the base event ID. For recurring event instances, use the instance ID format with
 * the timestamp suffix. To delete all occurrences of a recurring event, use the base event ID
 * without the timestamp suffix.
 *
 * @param params - The input parameters for deleting the event
 * @param params.event_id - The unique identifier of the event to delete (required)
 * @param params.calendar_id - The calendar identifier (defaults to 'primary')
 * @returns Promise resolving to the deletion confirmation data
 * @throws Error if event_id is missing or if the tool execution fails
 *
 * @example
 * // Delete a standalone event from primary calendar
 * const result = await request({ event_id: 'abc123def456' });
 *
 * @example
 * // Delete a specific instance of a recurring event
 * const result = await request({
 *   calendar_id: 'user@example.com',
 *   event_id: 'abc123def456_20260522T093000Z'
 * });
 */
export async function request(params: DeleteEventParams): Promise<DeleteEventData> {
  // Validate required parameters
  if (!params.event_id) {
    throw new Error('Missing required parameter: event_id');
  }

  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, DeleteEventParams>(
    '6874a16d565d2b53f95cd043',
    'GOOGLECALENDAR_DELETE_EVENT',
    params
  );

  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }

  let toolData: DeleteEventResponse;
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