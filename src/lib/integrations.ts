import { request as notionQueryDatabase } from "@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_QUERY_DATABASE";
import { request as notionInsertRow } from "@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_INSERT_ROW_DATABASE";
import { request as notionFetchDatabase } from "@/sdk/mcp-clients/686de4616fd1cae1afbb55b9/NOTION_FETCH_DATABASE";
import { request as gcalCreateEvent } from "@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_CREATE_EVENT";
import { request as gcalFindEvent } from "@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_FIND_EVENT";
import { request as gcalListCalendars } from "@/sdk/mcp-clients/6874a16d565d2b53f95cd043/GOOGLECALENDAR_LIST_CALENDARS";

// ========================
// Types
// ========================

export type IntegrationTask = {
	id: string;
	title: string;
	priority: string;
	completed: boolean;
	assignee?: string;
	phase: string;
};

export type IntegrationPhase = {
	name: string;
	hours: number;
	percentage: number;
};

export type NotionConfig = {
	databaseId: string;
	integrationKey?: string;
};

export type CalendarConfig = {
	calendarId: string;
};

type CalendarListItem = {
	id?: string;
	summary?: string;
	primary?: boolean;
};

// ========================
// Notion Integration
// ========================

/**
 * Extracts a Notion database UUID from various input formats:
 * - Full URL: https://www.notion.so/workspace/abc123...?v=...
 * - Full URL without workspace: https://www.notion.so/abc123...?v=...
 * - UUID with hyphens: 2c843c10-7ecd-8144-8837-d577eb34cf6f
 * - UUID without hyphens: 2c843c107ecd81448837d577eb34cf6f
 * - Raw 32-char hex string
 */
export function extractNotionDatabaseId(input: string): string | null {
	const trimmed = input.trim();
	if (!trimmed) return null;

	// UUID pattern with hyphens (8-4-4-4-12)
	const uuidWithHyphens = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
	// 32 consecutive hex characters (UUID without hyphens)
	const uuidWithoutHyphens = /[0-9a-f]{32}/i;

	// Try to find a UUID with hyphens first
	const hyphenMatch = trimmed.match(uuidWithHyphens);
	if (hyphenMatch) {
		return hyphenMatch[0].toLowerCase();
	}

	// If it looks like a URL or long string, try to extract 32 hex chars
	// Notion URLs contain the ID as 32 hex chars without hyphens in the path
	if (trimmed.includes("notion.so") || trimmed.includes("notion.site")) {
		// Remove query params and hash
		const urlPath = trimmed.split("?")[0].split("#")[0];
		// Get the last path segment which is typically the database ID
		const segments = urlPath.split("/").filter(Boolean);
		for (let i = segments.length - 1; i >= 0; i--) {
			const segment = segments[i];
			// The segment might have a title prefix like "My-Database-abc123..."
			// The hex ID is at the end of the segment
			const hexMatch = segment.match(/([0-9a-f]{32})$/i);
			if (hexMatch) {
				const raw = hexMatch[1].toLowerCase();
				// Format as UUID with hyphens: 8-4-4-4-12
				return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
			}
		}
	}

	// Try matching 32 hex chars anywhere (for plain hex IDs without hyphens)
	const hexMatch = trimmed.match(uuidWithoutHyphens);
	if (hexMatch) {
		const raw = hexMatch[0].toLowerCase();
		return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
	}

	return null;
}

export async function exportTasksToNotion(
	databaseId: string,
	tasks: IntegrationTask[],
): Promise<{ exported: number; errors: string[] }> {
	const errors: string[] = [];
	let exported = 0;

	for (const task of tasks) {
		try {
			await notionInsertRow({
				database_id: databaseId,
				properties: [
					{ name: "Tarefa", type: "title", value: task.title },
					{ name: "Prioridade", type: "select", value: task.priority },
					{
						name: "Concluída",
						type: "checkbox",
						value: task.completed ? "True" : "False",
					},
					{ name: "Fase", type: "select", value: task.phase },
					...(task.assignee
						? [
								{
									name: "Responsável" as const,
									type: "rich_text" as const,
									value: task.assignee,
								},
							]
						: []),
				],
				icon: task.completed ? "✅" : "📋",
			});
			exported++;
		} catch (error) {
			const msg =
				error instanceof Error ? error.message : "Erro desconhecido";
			errors.push(`Tarefa "${task.title}": ${msg}`);
		}
	}

	return { exported, errors };
}

export async function exportPhasesToNotion(
	databaseId: string,
	phases: IntegrationPhase[],
	jamName: string,
	startTime: number | null,
): Promise<{ exported: number; errors: string[] }> {
	const errors: string[] = [];
	let exported = 0;

	let phaseStartDate = startTime ? new Date(startTime) : new Date();

	for (const phase of phases) {
		try {
			const phaseEndDate = new Date(
				phaseStartDate.getTime() + phase.hours * 3600000,
			);

			await notionInsertRow({
				database_id: databaseId,
				properties: [
					{
						name: "Fase",
						type: "title",
						value: `${jamName} - ${phase.name}`,
					},
					{
						name: "Duração",
						type: "rich_text",
						value: `${phase.hours}h (${phase.percentage}%)`,
					},
					{
						name: "Data",
						type: "date",
						value: `${phaseStartDate.toISOString().split(".")[0]}/${phaseEndDate.toISOString().split(".")[0]}`,
					},
				],
				icon: "📅",
			});
			exported++;
			phaseStartDate = phaseEndDate;
		} catch (error) {
			const msg =
				error instanceof Error ? error.message : "Erro desconhecido";
			errors.push(`Fase "${phase.name}": ${msg}`);
		}
	}

	return { exported, errors };
}

export async function importTasksFromNotion(
	databaseId: string,
): Promise<{ tasks: IntegrationTask[]; errors: string[] }> {
	const errors: string[] = [];
	const tasks: IntegrationTask[] = [];

	try {
		const result = await notionQueryDatabase({
			database_id: databaseId,
			page_size: 100,
		});

		if (result.results) {
			for (const page of result.results) {
				try {
					const props = page.properties || {};

					// Extract title - look for any title-type property
					let title = "";
					let priority = "important";
					let completed = false;
					let phase = "Desenvolvimento Principal";
					let assignee = "";

					for (const [key, val] of Object.entries(props)) {
						const prop = val as Record<string, unknown>;
						if (prop.type === "title") {
							const titleArr = prop.title as
								| Array<{ plain_text?: string }>
								| undefined;
							title =
								titleArr
									?.map((t) => t.plain_text || "")
									.join("") || "";
						}
						if (
							prop.type === "select" &&
							(key.toLowerCase().includes("prioridade") ||
								key.toLowerCase().includes("priority"))
						) {
							const sel = prop.select as {
								name?: string;
							} | null;
							const selName = sel?.name?.toLowerCase() || "";
							if (
								selName === "essential" ||
								selName === "essencial"
							)
								priority = "essential";
							else if (
								selName === "extra" ||
								selName === "baixa"
							)
								priority = "extra";
							else priority = "important";
						}
						if (prop.type === "checkbox") {
							if (
								key.toLowerCase().includes("conclu") ||
								key.toLowerCase().includes("complet") ||
								key.toLowerCase().includes("done")
							) {
								completed = prop.checkbox === true;
							}
						}
						if (
							prop.type === "select" &&
							(key.toLowerCase().includes("fase") ||
								key.toLowerCase().includes("phase"))
						) {
							const sel = prop.select as {
								name?: string;
							} | null;
							phase = sel?.name || phase;
						}
						if (
							prop.type === "rich_text" &&
							(key.toLowerCase().includes("responsável") ||
								key.toLowerCase().includes("responsavel") ||
								key.toLowerCase().includes("assignee"))
						) {
							const rtArr = prop.rich_text as
								| Array<{ plain_text?: string }>
								| undefined;
							assignee =
								rtArr
									?.map((t) => t.plain_text || "")
									.join("") || "";
						}
					}

					if (title) {
						tasks.push({
							id: `notion-${page.id}`,
							title,
							priority: priority as IntegrationTask["priority"],
							completed,
							phase,
							assignee: assignee || undefined,
						});
					}
				} catch (err) {
					const msg =
						err instanceof Error ? err.message : "Erro ao parsear";
					errors.push(msg);
				}
			}
		}
	} catch (error) {
		const msg =
			error instanceof Error ? error.message : "Erro desconhecido";
		errors.push(`Erro ao consultar Notion: ${msg}`);
	}

	return { tasks, errors };
}

export async function importDatesFromNotion(
	databaseId: string,
): Promise<{
	events: Array<{ title: string; start: string; end?: string }>;
	errors: string[];
}> {
	const errors: string[] = [];
	const events: Array<{ title: string; start: string; end?: string }> = [];

	try {
		const result = await notionQueryDatabase({
			database_id: databaseId,
			page_size: 100,
		});

		if (result.results) {
			for (const page of result.results) {
				try {
					const props = page.properties || {};
					let title = "";
					let startDate = "";
					let endDate = "";

					for (const [, val] of Object.entries(props)) {
						const prop = val as Record<string, unknown>;
						if (prop.type === "title") {
							const titleArr = prop.title as
								| Array<{ plain_text?: string }>
								| undefined;
							title =
								titleArr
									?.map((t) => t.plain_text || "")
									.join("") || "";
						}
						if (prop.type === "date" && prop.date) {
							const dateObj = prop.date as {
								start?: string;
								end?: string;
							};
							if (dateObj.start) startDate = dateObj.start;
							if (dateObj.end) endDate = dateObj.end;
						}
					}

					if (title && startDate) {
						events.push({
							title,
							start: startDate,
							end: endDate || undefined,
						});
					}
				} catch (err) {
					const msg =
						err instanceof Error ? err.message : "Erro ao parsear";
					errors.push(msg);
				}
			}
		}
	} catch (error) {
		const msg =
			error instanceof Error ? error.message : "Erro desconhecido";
		errors.push(`Erro ao consultar Notion: ${msg}`);
	}

	return { events, errors };
}

export async function validateNotionDatabase(
	databaseId: string,
): Promise<{ valid: boolean; name: string; error?: string }> {
	try {
		const db = await notionFetchDatabase({ database_id: databaseId });
		const name =
			db.title?.map((t) => t.plain_text).join("") ||
			"Database sem título";
		return { valid: true, name };
	} catch (error) {
		const msg =
			error instanceof Error ? error.message : "Erro desconhecido";
		const lowerMsg = msg.toLowerCase();

		// Provide user-friendly error messages based on common Notion API errors
		if (lowerMsg.includes("not_found") || lowerMsg.includes("could not find") || lowerMsg.includes("object not found")) {
			return {
				valid: false,
				name: "",
				error: "Banco de dados não encontrado. Verifique se você compartilhou o database com a integração do Notion (clique em '...' > 'Conexões' > adicione a integração Jamify).",
			};
		}
		if (lowerMsg.includes("unauthorized") || lowerMsg.includes("forbidden") || lowerMsg.includes("restrict") || lowerMsg.includes("permission") || lowerMsg.includes("access")) {
			return {
				valid: false,
				name: "",
				error: "Sem permissão de acesso. Abra o banco de dados no Notion, clique em '...' no canto superior direito, vá em 'Conexões' e adicione a integração.",
			};
		}
		if (lowerMsg.includes("validation_error") || lowerMsg.includes("invalid")) {
			return {
				valid: false,
				name: "",
				error: "ID inválido. Certifique-se de que o link ou ID é de um banco de dados (database), e não de uma página.",
			};
		}
		if (lowerMsg.includes("rate_limit") || lowerMsg.includes("rate limit")) {
			return {
				valid: false,
				name: "",
				error: "Limite de requisições atingido. Aguarde alguns segundos e tente novamente.",
			};
		}

		return {
			valid: false,
			name: "",
			error: `Erro ao conectar: ${msg}. Verifique se o database foi compartilhado com a integração do Notion.`,
		};
	}
}

// ========================
// Google Calendar Integration
// ========================

export async function exportPhasesToGoogleCalendar(
	calendarId: string,
	phases: IntegrationPhase[],
	jamName: string,
	startTime: number | null,
): Promise<{ exported: number; errors: string[] }> {
	const errors: string[] = [];
	let exported = 0;

	let phaseStartDate = startTime ? new Date(startTime) : new Date();

	for (const phase of phases) {
		try {
			const startDatetime = phaseStartDate
				.toISOString()
				.replace(/\.\d{3}Z$/, "");

			await gcalCreateEvent({
				calendar_id: calendarId,
				summary: `[Jamify] ${jamName} - ${phase.name}`,
				description: `Fase da Game Jam: ${phase.name}\nDuração: ${phase.hours}h (${phase.percentage}% do total)\nJam: ${jamName}`,
				start_datetime: startDatetime,
				event_duration_hour: Math.floor(phase.hours),
				event_duration_minutes: Math.round((phase.hours % 1) * 60),
				create_meeting_room: false,
			});
			exported++;
			phaseStartDate = new Date(
				phaseStartDate.getTime() + phase.hours * 3600000,
			);
		} catch (error) {
			const msg =
				error instanceof Error ? error.message : "Erro desconhecido";
			errors.push(`Fase "${phase.name}": ${msg}`);
		}
	}

	return { exported, errors };
}

export async function exportTaskDeadlinesToGoogleCalendar(
	calendarId: string,
	tasks: IntegrationTask[],
	phases: IntegrationPhase[],
	jamName: string,
	startTime: number | null,
): Promise<{ exported: number; errors: string[] }> {
	const errors: string[] = [];
	let exported = 0;

	// Calculate phase start times to position tasks
	const phaseStarts: Record<string, Date> = {};
	let currentStart = startTime ? new Date(startTime) : new Date();
	for (const phase of phases) {
		phaseStarts[phase.name] = new Date(currentStart);
		currentStart = new Date(currentStart.getTime() + phase.hours * 3600000);
	}

	// Only export incomplete tasks
	const pendingTasks = tasks.filter((t) => !t.completed);

	for (const task of pendingTasks) {
		try {
			const phaseStart = phaseStarts[task.phase] || new Date();
			const startDatetime = phaseStart
				.toISOString()
				.replace(/\.\d{3}Z$/, "");

			await gcalCreateEvent({
				calendar_id: calendarId,
				summary: `[Jamify] ${task.title}`,
				description: `Tarefa: ${task.title}\nPrioridade: ${task.priority}\nFase: ${task.phase}${task.assignee ? `\nResponsável: ${task.assignee}` : ""}\nJam: ${jamName}`,
				start_datetime: startDatetime,
				event_duration_minutes: 30,
				create_meeting_room: false,
			});
			exported++;
		} catch (error) {
			const msg =
				error instanceof Error ? error.message : "Erro desconhecido";
			errors.push(`Tarefa "${task.title}": ${msg}`);
		}
	}

	return { exported, errors };
}

export async function importEventsFromGoogleCalendar(
	calendarId: string,
	timeMin?: string,
	timeMax?: string,
): Promise<{
	events: Array<{
		id: string;
		title: string;
		start: string;
		end?: string;
		description?: string;
	}>;
	errors: string[];
}> {
	const errors: string[] = [];
	const events: Array<{
		id: string;
		title: string;
		start: string;
		end?: string;
		description?: string;
	}> = [];

	try {
		const result = await gcalFindEvent({
			calendar_id: calendarId,
			max_results: 50,
			single_events: true,
			order_by: "startTime",
			timeMin: timeMin || new Date().toISOString(),
			timeMax:
				timeMax ||
				new Date(Date.now() + 30 * 24 * 3600000).toISOString(),
		});

		const eventItems =
			result.event_data?.event_data || result.items || [];

		for (const event of eventItems) {
			const ev = event as Record<string, unknown>;
			const start = ev.start as {
				dateTime?: string;
				date?: string;
			} | null;
			const end = ev.end as {
				dateTime?: string;
				date?: string;
			} | null;
			const summary = (ev.summary as string) || "Sem título";
			const description = (ev.description as string) || "";

			if (start) {
				events.push({
					id: (ev.id as string) || `gcal-${Date.now()}`,
					title: summary,
					start: start.dateTime || start.date || "",
					end: end?.dateTime || end?.date || undefined,
					description,
				});
			}
		}
	} catch (error) {
		const msg =
			error instanceof Error ? error.message : "Erro desconhecido";
		errors.push(`Erro ao buscar eventos: ${msg}`);
	}

	return { events, errors };
}

export async function listGoogleCalendars(): Promise<{
	calendars: Array<{ id: string; name: string; primary: boolean }>;
	errors: string[];
}> {
	const errors: string[] = [];
	const calendars: Array<{ id: string; name: string; primary: boolean }> = [];

	try {
		const result = await gcalListCalendars({ max_results: 50 });

		if (result.calendars) {
			for (const cal of result.calendars) {
				const c = cal as CalendarListItem;
				calendars.push({
					id: c.id || "",
					name: c.summary || "Sem nome",
					primary: c.primary || false,
				});
			}
		}
	} catch (error) {
		const msg =
			error instanceof Error ? error.message : "Erro desconhecido";
		errors.push(`Erro ao listar calendários: ${msg}`);
	}

	return { calendars, errors };
}

// ========================
// Local Storage helpers for integration config
// ========================

const NOTION_CONFIG_KEY = "jamify-notion-config";
const GCAL_CONFIG_KEY = "jamify-gcal-config";

export function getSavedNotionConfig(): NotionConfig | null {
	const stored = localStorage.getItem(NOTION_CONFIG_KEY);
	if (!stored) return null;
	try {
		return JSON.parse(stored);
	} catch {
		return null;
	}
}

export function saveNotionConfig(config: NotionConfig): void {
	localStorage.setItem(NOTION_CONFIG_KEY, JSON.stringify(config));
}

export function clearNotionConfig(): void {
	localStorage.removeItem(NOTION_CONFIG_KEY);
}

export function getSavedCalendarConfig(): CalendarConfig | null {
	const stored = localStorage.getItem(GCAL_CONFIG_KEY);
	if (!stored) return null;
	try {
		return JSON.parse(stored);
	} catch {
		return null;
	}
}

export function saveCalendarConfig(config: CalendarConfig): void {
	localStorage.setItem(GCAL_CONFIG_KEY, JSON.stringify(config));
}

export function clearCalendarConfig(): void {
	localStorage.removeItem(GCAL_CONFIG_KEY);
}
