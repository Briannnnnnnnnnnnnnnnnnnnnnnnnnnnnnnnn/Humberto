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
 * Properties for birthday events
 */
export interface BirthdayProperties {
  /** Contact ID in format 'people/c12345' from Google People API. REQUIRED when type is not 'birthday'. */
  contact?: string | null;
  /** Custom type name when type is 'other'. Requires valid contact field. */
  customTypeName?: string | null;
  /** Type of birthday event: 'birthday', 'anniversary', or 'other'. Default 'birthday' works without contact field. */
  type?: 'birthday' | 'anniversary' | 'other' | null;
}

/**
 * Properties for focusTime events. REQUIRES Google Workspace Enterprise account with Focus Time feature enabled.
 */
export interface FocusTimeProperties {
  /** Auto decline mode: 'declineNone' (no invitations declined), 'declineAllConflictingInvitations' (all conflicting invitations declined), or 'declineOnlyNewConflictingInvitations' (only new conflicting invitations declined). */
  autoDeclineMode?: 'declineNone' | 'declineAllConflictingInvitations' | 'declineOnlyNewConflictingInvitations' | null;
  /** Chat status during focus time: 'active' or 'doNotDisturb'. */
  chatStatus?: 'active' | 'doNotDisturb' | null;
  /** Message to include in declined meeting invitations. Only used when autoDeclineMode is set. */
  declineMessage?: string | null;
}

/**
 * Properties for outOfOffice events
 */
export interface OutOfOfficeProperties {
  /** Auto decline mode: 'declineNone' (no invitations declined), 'declineAllConflictingInvitations' (all conflicting invitations declined), or 'declineOnlyNewConflictingInvitations' (only new conflicting invitations declined). RECURRING EVENT RESTRICTION: For recurring out-of-office events, ONLY 'declineOnlyNewConflictingInvitations' is allowed. Cannot use 'declineAllConflictingInvitations' for recurring OOO (Google Calendar prevents retroactively declining existing meetings). REQUIRES Google Workspace (paid business subscription, e.g., Business Starter at $6/user/month). Personal Gmail accounts cannot use this feature. */
  autoDeclineMode?: 'declineNone' | 'declineAllConflictingInvitations' | 'declineOnlyNewConflictingInvitations' | null;
  /** Message to include in declined meeting invitations. Only used when autoDeclineMode is set. */
  declineMessage?: string | null;
}

/**
 * Custom working location with a display label
 */
export interface WorkingLocationCustom {
  /** Label for a custom working location (e.g., 'Client site'). */
  label: string;
}

/**
 * Empty object marker for home office working location
 */
export interface WorkingLocationHomeOffice {
  // Empty object marker for home office
}

/**
 * Office-based working location details
 */
export interface WorkingLocationOffice {
  /** Optional building identifier from org Resources. */
  buildingId?: string | null;
  /** Optional desk identifier. */
  deskId?: string | null;
  /** Optional floor identifier. */
  floorId?: string | null;
  /** Optional floor section identifier. */
  floorSectionId?: string | null;
  /** Office name displayed in Calendar clients (e.g., building name). */
  label?: string | null;
}

/**
 * Properties for workingLocation events. REQUIRES Google Workspace Enterprise.
 * Constraints: Must set transparency='transparent' and visibility='public'. Description must be omitted.
 */
export interface WorkingLocationProperties {
  /** Custom working location with a display label. */
  customLocation?: WorkingLocationCustom | null;
  /** If present, specifies that the user is working at home. */
  homeOffice?: WorkingLocationHomeOffice | null;
  /** Office-based working location details. */
  officeLocation?: WorkingLocationOffice | null;
  /** Type of working location ('homeOffice' | 'officeLocation' | 'customLocation'). */
  type: 'homeOffice' | 'officeLocation' | 'customLocation';
}

/**
 * Input parameters for updating a Google Calendar event
 */
export interface UpdateEventParams {
  /** List of attendee email addresses. IMPORTANT: Only email addresses are accepted (e.g., 'user@example.com'). Plain names like 'John' or 'Andrew' cannot be used - you must provide the full email address. This tool does not resolve names to email addresses. */
  attendees?: string[] | null;
  /** Properties for birthday events. Only used when eventType is 'birthday'. */
  birthdayProperties?: BirthdayProperties | null;
  /** Identifier of the Google Calendar where the event resides. The value 'primary' targets the user's primary calendar. */
  calendar_id?: string;
  /** Defaults to True. When True, attempts to create a Google Meet link for the event. Google Workspace accounts will successfully receive a Meet link. Personal Gmail accounts and other unsupported accounts will gracefully fallback to creating an event without a Meet link when conference creation fails. Set to False to explicitly skip Meet link creation without any retry attempts. The fallback ensures event creation succeeds even when conference features are unavailable due to account limitations. */
  create_meeting_room?: boolean | null;
  /** Description of the event. Can contain HTML. Optional. Must be omitted for 'birthday' event type. */
  description?: string | null;
  /** Type of the event, immutable post-creation. 'workingLocation' (REQUIRES Google Workspace Enterprise). Note: 'fromGmail' events cannot be created via API. */
  eventType?: 'birthday' | 'default' | 'focusTime' | 'outOfOffice' | 'workingLocation';
  /** Number of hours for the event duration. Supports multi-day events (e.g., 240 hours = 10 days). For durations under 1 hour, use event_duration_minutes instead. */
  event_duration_hour?: number;
  /** Duration in minutes (0-59 ONLY). NEVER use 60+ minutes - use event_duration_hour=1 instead. Maximum value is 59. Combined duration (hours + minutes) must be greater than 0. */
  event_duration_minutes?: number;
  /** REQUIRED. The unique identifier of the event to update. This parameter is MANDATORY - events cannot be updated by title, date, or other criteria. You MUST first retrieve the event_id by using GOOGLECALENDAR_FIND_EVENT or GOOGLECALENDAR_EVENTS_LIST to search for the event, then use the returned 'id' field here. */
  event_id: string;
  /** Extended properties of the event for storing custom metadata. Contains 'private' (visible only on this calendar) and/or 'shared' (visible to all attendees) dictionaries mapping string keys to string values. Example: {'private': {'key1': 'value1'}, 'shared': {'key2': 'value2'}} */
  extended_properties?: Record<string, Record<string, string>> | null;
  /** Properties for focusTime events. Only used when eventType is 'focusTime'. */
  focusTimeProperties?: FocusTimeProperties | null;
  /** Whether attendees other than the organizer can invite others to the event. */
  guestsCanInviteOthers?: boolean | null;
  /** Whether attendees other than the organizer can see who the event's attendees are. */
  guestsCanSeeOtherGuests?: boolean | null;
  /** If True, guests can modify the event. */
  guests_can_modify?: boolean;
  /** Geographic location of the event as free-form text. */
  location?: string | null;
  /** Properties for outOfOffice events. Only used when eventType is 'outOfOffice'. REQUIRES Google Workspace account (paid business subscription, e.g., Business Starter at $6/user/month) with Out of Office feature enabled. Personal Gmail accounts cannot create outOfOffice events. */
  outOfOfficeProperties?: OutOfOfficeProperties | null;
  /** List of RRULE, EXRULE, RDATE, EXDATE lines for recurring events. Supported frequencies: DAILY, WEEKLY, MONTHLY, YEARLY. For recurring events, start.timeZone and end.timeZone must be present. UNTIL values follow RFC 5545: date-only (YYYYMMDD) for all-day events, or UTC datetime with Z suffix (YYYYMMDDTHHMMSSZ) for timed events. UNTIL values with time but missing Z suffix are auto-corrected. Provide an empty list to remove recurrence so the event becomes non-recurring. */
  recurrence?: string[] | null;
  /** Defaults to True. Whether to send updates to the attendees. */
  send_updates?: boolean | null;
  /** REQUIRED. Event start time in ISO 8601 format: YYYY-MM-DDTHH:MM:SS. IMPORTANT: Natural language expressions like 'tomorrow', 'next Monday', '2pm tomorrow' are NOT supported and will be rejected. You must provide the exact date and time in ISO format. Fractional seconds (e.g., .000) and timezone info (Z, +, -) will be automatically stripped if provided. Examples: '2025-01-16T13:00:00', '2025-01-16T13:00'. */
  start_datetime: string;
  /** Summary (title) of the event. */
  summary?: string | null;
  /** IANA timezone name (e.g., 'America/New_York'). Required if datetime is naive. For recurring events, start and end must include a timeZone. If not provided, UTC is used. If datetime includes timezone info (Z or offset), this field is optional and defaults to UTC. */
  timezone?: string | null;
  /** 'opaque' (busy) or 'transparent' (available). */
  transparency?: 'opaque' | 'transparent';
  /** Event visibility: 'default', 'public', 'private', or 'confidential'. */
  visibility?: 'default' | 'public' | 'private' | 'confidential';
  /** Working location properties for workingLocation events. Must include 'type' field with value: 'homeOffice', 'officeLocation', or 'customLocation'. REQUIRES Google Workspace Enterprise account. Event must have transparency='transparent' and visibility='public'. */
  workingLocationProperties?: WorkingLocationProperties | null;
}

/**
 * Attachment details
 */
export interface Attachment {
  fileId?: string | null;
  fileUrl?: string | null;
  iconLink?: string | null;
  mimeType?: string | null;
  title?: string | null;
}

/**
 * Attendee information
 */
export interface Attendee {
  /** Number of additional guests brought by the attendee */
  additionalGuests?: number | null;
  /** Response comment */
  comment?: string | null;
  /** Attendee name */
  displayName?: string | null;
  /** Attendee email address */
  email: string;
  /** Attendee profile ID */
  id?: string | null;
  /** Is optional */
  optional?: boolean | null;
  /** Is organizer */
  organizer?: boolean | null;
  /** Is the attendee a resource (e.g., a room) */
  resource?: boolean | null;
  /** Attendee response status: needsAction, declined, tentative, accepted */
  responseStatus: string;
  /** Is this the authenticated user's calendar */
  self?: boolean | null;
}

/**
 * Conference solution key
 */
export interface ConferenceSolutionKey {
  /** Conference solution type (e.g., hangoutsMeet) */
  type?: string | null;
}

/**
 * Conference create status
 */
export interface ConferenceCreateStatus {
  /** Create request status (pending, fulfilled, rejected) */
  statusCode?: string | null;
}

/**
 * Conference create request
 */
export interface ConferenceCreateRequest {
  conferenceSolutionKey?: ConferenceSolutionKey | null;
  /** Client-specified unique request ID */
  requestId?: string | null;
  status?: ConferenceCreateStatus | null;
}

/**
 * Conference entry point
 */
export interface ConferenceEntryPoint {
  /** Access code */
  accessCode?: string | null;
  /** Type: video, phone, sip, or more */
  entryPointType?: string | null;
  /** Display label */
  label?: string | null;
  /** Meeting code */
  meetingCode?: string | null;
  /** Passcode */
  passcode?: string | null;
  /** Password */
  password?: string | null;
  /** Phone PIN */
  pin?: string | null;
  /** Two-letter region code (ISO 3166-1 alpha-2) */
  regionCode?: string | null;
  /** URI for joining */
  uri?: string | null;
}

/**
 * Conference solution key
 */
export interface ConferenceSolutionKeyInner {
  /** Solution type */
  type?: string | null;
}

/**
 * Conference solution
 */
export interface ConferenceSolution {
  /** Icon URI */
  iconUri?: string | null;
  key?: ConferenceSolutionKeyInner | null;
  /** Solution name */
  name?: string | null;
}

/**
 * Conference data
 */
export interface ConferenceData {
  /** Identifier for the conference */
  conferenceId?: string | null;
  conferenceSolution?: ConferenceSolution | null;
  createRequest?: ConferenceCreateRequest | null;
  entryPoints?: ConferenceEntryPoint[] | null;
  /** Conference notes */
  notes?: string | null;
  /** Opaque signature for validation */
  signature?: string | null;
}

/**
 * User information (creator/organizer)
 */
export interface UserInfo {
  /** Display name of the user. */
  displayName?: string | null;
  /** Email address of the user. */
  email: string;
  /** Profile ID, if available. */
  id?: string | null;
  /** Whether this person corresponds to the calendar on which this copy of the event appears. */
  self?: boolean | null;
}

/**
 * Event date/time information
 */
export interface EventDateTime {
  /** Date for all-day events (YYYY-MM-DD). */
  date?: string | null;
  /** RFC3339 date-time for timed events. */
  dateTime?: string | null;
  /** Time zone for the time specified. */
  timeZone?: string | null;
}

/**
 * Extended properties
 */
export interface ExtendedProperties {
  /** Private key/value properties */
  private?: Record<string, string> | null;
  /** Shared key/value properties */
  shared?: Record<string, string> | null;
}

/**
 * Focus time properties in response
 */
export interface FocusTimePropertiesResponse {
  /** declineNone, declineAllConflictingInvitations, declineOnlyNewConflictingInvitations */
  autoDeclineMode?: string | null;
  /** Chat status during focus time */
  chatStatus?: string | null;
  /** Message used for declined invitations */
  declineMessage?: string | null;
}

/**
 * Gadget information (deprecated)
 */
export interface Gadget {
  display?: string | null;
  height?: number | null;
  iconLink?: string | null;
  link?: string | null;
  preferences?: Record<string, string> | null;
  title?: string | null;
  type?: string | null;
  width?: number | null;
}

/**
 * Out of office properties in response
 */
export interface OutOfOfficePropertiesResponse {
  /** declineNone, declineAllConflictingInvitations, declineOnlyNewConflictingInvitations */
  autoDeclineMode?: string | null;
  /** Message used for auto-declined invitations */
  declineMessage?: string | null;
}

/**
 * Reminder override
 */
export interface ReminderOverride {
  /** Reminder method: email or popup */
  method: string;
  /** Minutes before start to trigger */
  minutes: number;
}

/**
 * Reminders information
 */
export interface Reminders {
  /** Override reminders if useDefault is false */
  overrides?: ReminderOverride[] | null;
  /** Whether the default reminders of the calendar are used. */
  useDefault: boolean;
}

/**
 * Source information
 */
export interface Source {
  /** Source title */
  title?: string | null;
  /** Source URL */
  url?: string | null;
}

/**
 * Working location custom in response
 */
export interface WorkingLocationCustomResponse {
  label?: string | null;
}

/**
 * Working location home office in response
 */
export interface WorkingLocationHomeOfficeResponse {
  label?: string | null;
}

/**
 * Working location office in response
 */
export interface WorkingLocationOfficeResponse {
  buildingId?: string | null;
  deskId?: string | null;
  floorId?: string | null;
  floorSectionId?: string | null;
  label?: string | null;
}

/**
 * Working location properties in response
 */
export interface WorkingLocationPropertiesResponse {
  customLocation?: WorkingLocationCustomResponse | null;
  homeOffice?: WorkingLocationHomeOfficeResponse | null;
  officeLocation?: WorkingLocationOfficeResponse | null;
  /** homeOffice, officeLocation, or customLocation */
  type?: string | null;
}

/**
 * The updated Google Calendar event resource
 */
export interface UpdatedEventData {
  /** Whether attendees other than the organizer can invite themselves */
  anyoneCanAddSelf?: boolean | null;
  /** File attachments for the event */
  attachments?: Attachment[] | null;
  /** The attendees of the event. */
  attendees?: Attendee[] | null;
  /** Whether attendees were omitted from the API response. */
  attendeesOmitted?: boolean | null;
  /** ID of the color used to display this event. */
  colorId?: string | null;
  /** Information about conference solutions attached to the event */
  conferenceData?: ConferenceData | null;
  /** Creation time (RFC3339 timestamp). */
  created: string;
  /** Creator of the event */
  creator: UserInfo;
  /** Description of the event. May contain HTML. */
  description?: string | null;
  /** End time of the event */
  end: EventDateTime;
  /** Whether the end time is unspecified */
  endTimeUnspecified?: boolean | null;
  /** ETag of the event resource. */
  etag: string;
  /** Type of the event, e.g., default, outOfOffice, focusTime, workingLocation, fromGmail */
  eventType: string;
  /** Extended properties for private and shared use */
  extendedProperties?: ExtendedProperties | null;
  /** Properties for a focus time event */
  focusTimeProperties?: FocusTimePropertiesResponse | null;
  /** Gadget attached to the event (deprecated) */
  gadget?: Gadget | null;
  /** Whether attendees can invite others */
  guestsCanInviteOthers?: boolean | null;
  /** Whether attendees other than the organizer can modify the event */
  guestsCanModify?: boolean | null;
  /** Whether attendees can see the guest list */
  guestsCanSeeOtherGuests?: boolean | null;
  /** Link to the Google Meet (deprecated in favor of conferenceData) */
  hangoutLink?: string | null;
  /** Absolute link to the Google Calendar Web UI for this event. */
  htmlLink: string;
  /** Globally unique identifier as defined in RFC5545. */
  iCalUID: string;
  /** Opaque identifier of the event. Unique within a calendar. */
  id: string;
  /** Type of the resource. Always 'calendar#event'. */
  kind: string;
  /** Geographic location of the event. */
  location?: string | null;
  /** Whether this event is locked and cannot be modified by attendees */
  locked?: boolean | null;
  /** Organizer of the event */
  organizer: UserInfo;
  /** For instances of recurring events, the time at which this recurrence instance starts. */
  originalStartTime?: EventDateTime | null;
  /** Properties for an out-of-office event */
  outOfOfficeProperties?: OutOfOfficePropertiesResponse | null;
  /** Whether this is a private copy of the event */
  privateCopy?: boolean | null;
  /** List of RRULE/EXRULE/RDATE/EXDATE lines for a recurring event */
  recurrence?: string[] | null;
  /** ID of the recurring event to which this instance belongs */
  recurringEventId?: string | null;
  /** Information about the event's reminders for the authenticated user */
  reminders: Reminders;
  /** Sequence number as defined in RFC5545. Incremented on changes. */
  sequence: number;
  /** Source from which the event was created */
  source?: Source | null;
  /** Start time of the event */
  start: EventDateTime;
  /** Status of the event: confirmed, tentative, or cancelled. */
  status: string;
  /** Title of the event. */
  summary: string;
  /** opaque (blocks) or transparent (does not block) */
  transparency?: string | null;
  /** Last modification time (RFC3339 timestamp). */
  updated: string;
  /** Visibility of the event: default, public, private */
  visibility?: string | null;
  /** Properties for a working location event */
  workingLocationProperties?: WorkingLocationPropertiesResponse | null;
}

/**
 * Output data containing the updated event
 */
export interface UpdateEventData {
  /** The updated Google Calendar event resource returned after a successful update. */
  response_data: UpdatedEventData;
}

/**
 * Internal response wrapper interface
 */
interface UpdateEventResponse {
  successful: boolean;
  data?: UpdateEventData;
  error?: string | null;
}

/**
 * Updates an existing Google Calendar event with new details.
 * 
 * This function allows you to modify various aspects of a calendar event including:
 * - Event title, description, and location
 * - Start time and duration
 * - Attendees and their permissions
 * - Event type (default, outOfOffice, focusTime, workingLocation, birthday)
 * - Recurrence rules
 * - Conference/meeting room settings
 * - Visibility and transparency
 * 
 * IMPORTANT: You must provide the event_id parameter. Events cannot be updated by title or date.
 * Use GOOGLECALENDAR_FIND_EVENT or GOOGLECALENDAR_EVENTS_LIST to retrieve the event_id first.
 *
 * @param params - The input parameters for updating the event
 * @returns Promise resolving to the updated event data
 * @throws Error if required parameters are missing or if the tool execution fails
 *
 * @example
 * const result = await request({
 *   event_id: 'abc123def456',
 *   start_datetime: '2025-01-20T14:00:00',
 *   summary: 'Updated Team Meeting',
 *   event_duration_hour: 1,
 *   event_duration_minutes: 30
 * });
 */
export async function request(params: UpdateEventParams): Promise<UpdateEventData> {
  // Validate required parameters
  if (!params.start_datetime) {
    throw new Error('Missing required parameter: start_datetime');
  }
  
  if (!params.event_id) {
    throw new Error('Missing required parameter: event_id');
  }
  
  // CRITICAL: Use MCPToolResponse and parse JSON response
  const mcpResponse = await callMCPTool<MCPToolResponse, UpdateEventParams>(
    '6874a16d565d2b53f95cd043',
    'GOOGLECALENDAR_UPDATE_EVENT',
    params
  );
  
  if (!mcpResponse.content?.[0]?.text) {
    throw new Error('Invalid MCP response format: missing content[0].text');
  }
  
  let toolData: UpdateEventResponse;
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