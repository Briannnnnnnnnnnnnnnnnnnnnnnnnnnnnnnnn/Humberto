import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
	Clock,
	PlayCircle,
	PauseCircle,
	CheckCircle2,
	AlertTriangle,
	Calendar,
	Users,
	Settings,
	Download,
	Plus,
	Trash2,
	Save,
	History,
	Zap,
	Target,
	Sparkles,
	ArrowLeft,
	ChevronDown,
	ChevronUp,
	X,
	Palette,
	Check,
	Loader2,
	Link2,
	Upload,
	CalendarPlus,
	FileText,
	ArrowRightLeft,
	ListChecks,
	KeyRound,
	ImageIcon,
	ClipboardList,
	Timer,
	Wand2,
	ChevronRight,
	Circle,
	CircleDot,
	MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
	type IntegrationTask,
	type NotionConfig,
	type CalendarConfig,
	exportTasksToNotion,
	exportPhasesToNotion,
	importTasksFromNotion,
	importDatesFromNotion,
	exportPhasesToGoogleCalendar,
	exportTaskDeadlinesToGoogleCalendar,
	importEventsFromGoogleCalendar,
	listGoogleCalendars,
	validateNotionDatabase,
	getSavedNotionConfig,
	saveNotionConfig,
	clearNotionConfig,
	getSavedCalendarConfig,
	saveCalendarConfig,
	clearCalendarConfig,
	extractNotionDatabaseId,
} from "@/lib/integrations";
import jamifyLogo from "@/assets/jamify-logo.svg";
import { JamORM, type JamModel } from "@/sdk/database/orm/orm_jam";
import { CustomizationORM, type CustomizationModel } from "@/sdk/database/orm/orm_customization";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
	component: App,
});

// Types
type Priority = "essential" | "important" | "extra";

type TaskStatus = "todo" | "in_progress" | "done";

type GameEngine = "Unity" | "Unreal" | "GameMaker" | "Godot" | "Custom";

type Phase = {
	name: string;
	hours: number;
	percentage: number;
};

type Task = {
	id: string;
	title: string;
	priority: Priority;
	completed: boolean;
	status: TaskStatus;
	assignee?: string;
	phase: string;
	notes?: string;
	description?: string;
};

type JamConfig = {
	duration: number;
	teamSize: number;
	engine: GameEngine;
	theme: string;
	gameStyle: string;
};

type Template = {
	id: string;
	name: string;
	config: JamConfig;
	phases: Phase[];
	createdAt: number;
};

type TeamMember = {
	id: string;
	name: string;
};

const defaultPhases: Phase[] = [
	{ name: "Ideação", hours: 2, percentage: 8 },
	{ name: "Prototipagem", hours: 4, percentage: 17 },
	{ name: "Desenvolvimento Principal", hours: 12, percentage: 50 },
	{ name: "Polimento", hours: 4, percentage: 17 },
	{ name: "Build Final & Submissão", hours: 2, percentage: 8 },
];

const defaultTasks: Omit<Task, "id">[] = [
	{
		title: "Criar tela de menu principal",
		priority: "essential",
		completed: false,
		status: "todo",
		phase: "Desenvolvimento Principal",
	},
	{
		title: "Implementar tela de game over",
		priority: "essential",
		completed: false,
		status: "todo",
		phase: "Desenvolvimento Principal",
	},
	{
		title: "Testar build final na plataforma alvo",
		priority: "essential",
		completed: false,
		status: "todo",
		phase: "Build Final & Submissão",
	},
	{
		title: "Verificar configurações corretas de exportação",
		priority: "essential",
		completed: false,
		status: "todo",
		phase: "Build Final & Submissão",
	},
	{
		title: "Adicionar música de fundo",
		priority: "important",
		completed: false,
		status: "todo",
		phase: "Polimento",
	},
	{
		title: "Implementar efeitos sonoros",
		priority: "important",
		completed: false,
		status: "todo",
		phase: "Polimento",
	},
	{
		title: "Polir elementos de UI/UX",
		priority: "important",
		completed: false,
		status: "todo",
		phase: "Polimento",
	},
	{
		title: "Adicionar efeitos de partículas",
		priority: "extra",
		completed: false,
		status: "todo",
		phase: "Polimento",
	},
	{
		title: "Criar nível tutorial",
		priority: "extra",
		completed: false,
		status: "todo",
		phase: "Desenvolvimento Principal",
	},
];

// Preset color palettes
const PRESET_THEME_COLORS = [
	{ name: "Zinc", value: "#18181b" },
	{ name: "Slate", value: "#1e293b" },
	{ name: "Midnight", value: "#0f172a" },
	{ name: "Charcoal", value: "#1c1917" },
	{ name: "Navy", value: "#172554" },
	{ name: "Forest", value: "#14532d" },
];

const PRESET_ACCENT_COLORS = [
	{ name: "Amarelo", value: "#eab308" },
	{ name: "Laranja", value: "#f97316" },
	{ name: "Verde", value: "#22c55e" },
	{ name: "Azul", value: "#3b82f6" },
	{ name: "Roxo", value: "#a855f7" },
	{ name: "Rosa", value: "#ec4899" },
	{ name: "Vermelho", value: "#ef4444" },
	{ name: "Ciano", value: "#06b6d4" },
];

// Parsed activity from bulk import
type ParsedActivity = {
	title: string;
	priority: Priority;
	estimatedMinutes: number;
	phase: string;
	reasoning: string;
};

// Keywords that help determine priority and phase assignment
const PRIORITY_KEYWORDS: Record<Priority, string[]> = {
	essential: [
		"implementar", "criar", "desenvolver", "programar", "configurar", "build",
		"deploy", "sistema", "core", "principal", "engine", "gameplay", "mecânica",
		"controle", "controles", "input", "salvar", "carregar", "save", "load",
		"compilar", "exportar", "submeter", "submissão", "entregar",
		"integrar", "banco", "database", "servidor", "api", "autenticação",
		"login", "registro", "segurança", "bug", "fix", "corrigir", "erro",
	],
	important: [
		"adicionar", "melhorar", "ajustar", "refinar", "otimizar", "testar",
		"teste", "testing", "ui", "ux", "interface", "menu", "hud", "tela",
		"som", "áudio", "música", "trilha", "animação", "animar", "sprite",
		"textura", "modelo", "asset", "arte", "visual", "gráfico",
		"level", "nível", "fase", "mapa", "cenário", "cena", "design",
		"balancear", "balanceamento", "feedback", "tutorial",
		"documentar", "documentação",
	],
	extra: [
		"polir", "polimento", "efeito", "partícula", "partículas", "extra",
		"bônus", "bonus", "opcional", "easter", "egg", "secreto",
		"conquista", "achievement", "ranking", "leaderboard", "placar",
		"decoração", "decorar", "detalhe", "detalhes", "cosméticos",
		"acessibilidade", "tradução", "localização", "idioma",
		"comentar", "comentários", "readme", "créditos",
	],
};

const PHASE_KEYWORDS: Record<string, string[]> = {
	"Ideação": [
		"ideia", "conceito", "brainstorm", "planejar", "planejamento", "plano",
		"design doc", "gdd", "documento", "referência", "pesquisar", "pesquisa",
		"escopo", "definir", "definição", "rascunho", "esboço",
	],
	"Prototipagem": [
		"protótipo", "prototipar", "testar conceito", "poc", "proof",
		"mockup", "wireframe", "layout", "esqueleto", "base",
		"estrutura", "arquitetura", "setup", "configurar ambiente",
	],
	"Desenvolvimento Principal": [
		"implementar", "programar", "desenvolver", "criar", "código",
		"gameplay", "mecânica", "sistema", "engine", "core",
		"controle", "input", "física", "colisão", "movimento",
		"inimigo", "jogador", "player", "npc", "ia", "ai",
		"level", "nível", "mapa", "cenário", "cena",
		"salvar", "carregar", "save", "load",
		"integrar", "api", "servidor", "banco", "database",
	],
	"Polimento": [
		"polir", "polimento", "ajustar", "refinar", "otimizar",
		"som", "áudio", "música", "trilha", "efeito sonoro",
		"animação", "animar", "sprite", "textura", "visual",
		"ui", "ux", "interface", "menu", "hud", "tela",
		"partícula", "feedback", "juice", "transição",
		"balancear", "balanceamento", "tutorial",
		"arte", "gráfico", "modelo", "asset",
	],
	"Build Final & Submissão": [
		"build", "compilar", "exportar", "deploy",
		"submeter", "submissão", "entregar", "entrega",
		"testar build", "testar final", "teste final",
		"bug", "fix", "corrigir", "erro",
		"readme", "créditos", "itch", "gamejolt",
		"screenshot", "trailer", "vídeo", "descrição",
		"empacotar", "zip", "upload",
	],
};

// Time estimation based on task complexity keywords
const TIME_KEYWORDS: Array<{ keywords: string[]; minutes: number }> = [
	{ keywords: ["implementar sistema", "criar engine", "desenvolver core", "programar gameplay", "mecânica principal"], minutes: 180 },
	{ keywords: ["implementar", "desenvolver", "programar", "criar sistema", "integrar"], minutes: 120 },
	{ keywords: ["criar", "adicionar", "fazer", "construir", "configurar"], minutes: 90 },
	{ keywords: ["ajustar", "melhorar", "otimizar", "refinar", "testar"], minutes: 60 },
	{ keywords: ["polir", "animar", "design", "arte", "visual"], minutes: 45 },
	{ keywords: ["corrigir", "fix", "bug", "erro"], minutes: 30 },
	{ keywords: ["adicionar som", "efeito", "partícula", "detalhe"], minutes: 30 },
	{ keywords: ["documentar", "readme", "créditos", "screenshot"], minutes: 20 },
	{ keywords: ["verificar", "checar", "revisar"], minutes: 15 },
];

function parseActivitiesList(text: string, phases: Phase[]): ParsedActivity[] {
	const lines = text
		.split(/\n/)
		.map((line) => line.replace(/^[\s\-\*\•\d\.]+/, "").trim())
		.filter((line) => line.length > 2);

	const phaseNames = phases.map((p) => p.name);

	return lines.map((line) => {
		const lower = line.toLowerCase();

		// Determine priority
		let priority: Priority = "important";
		let maxEssential = 0;
		let maxImportant = 0;
		let maxExtra = 0;

		for (const kw of PRIORITY_KEYWORDS.essential) {
			if (lower.includes(kw)) maxEssential++;
		}
		for (const kw of PRIORITY_KEYWORDS.important) {
			if (lower.includes(kw)) maxImportant++;
		}
		for (const kw of PRIORITY_KEYWORDS.extra) {
			if (lower.includes(kw)) maxExtra++;
		}

		if (maxEssential > maxImportant && maxEssential > maxExtra) {
			priority = "essential";
		} else if (maxExtra > maxEssential && maxExtra > maxImportant) {
			priority = "extra";
		} else if (maxImportant > 0) {
			priority = "important";
		} else if (maxEssential > 0) {
			priority = "essential";
		}

		// Determine phase
		let bestPhase = phaseNames[2] || "Desenvolvimento Principal";
		let bestPhaseScore = 0;

		for (const [phaseName, keywords] of Object.entries(PHASE_KEYWORDS)) {
			const matchingPhase = phaseNames.find(
				(p) => p.toLowerCase() === phaseName.toLowerCase()
			);
			if (!matchingPhase) continue;

			let score = 0;
			for (const kw of keywords) {
				if (lower.includes(kw)) score++;
			}
			if (score > bestPhaseScore) {
				bestPhaseScore = score;
				bestPhase = matchingPhase;
			}
		}

		// Estimate time
		let estimatedMinutes = 60;
		for (const entry of TIME_KEYWORDS) {
			const matched = entry.keywords.some((kw) => lower.includes(kw));
			if (matched) {
				estimatedMinutes = entry.minutes;
				break;
			}
		}

		// Generate reasoning
		const priorityLabel = priority === "essential" ? "Essencial" : priority === "important" ? "Importante" : "Extra";
		const timeStr = estimatedMinutes >= 60
			? `${Math.floor(estimatedMinutes / 60)}h${estimatedMinutes % 60 > 0 ? `${estimatedMinutes % 60}min` : ""}`
			: `${estimatedMinutes}min`;
		const reasoning = `${priorityLabel} | ~${timeStr} | ${bestPhase}`;

		return {
			title: line.charAt(0).toUpperCase() + line.slice(1),
			priority,
			estimatedMinutes,
			phase: bestPhase,
			reasoning,
		};
	});
}

// localStorage keys for jam persistence
const LS_ACTIVE_JAM_KEY = "jamify-active-jam";

interface LocalJamState {
	currentJamId: string | null;
	config: JamConfig;
	phases: Phase[];
	tasks: Task[];
	jamStartTime: number | null;
	jamFinished: boolean;
	teamMembers: TeamMember[];
}

function saveJamToLocalStorage(state: LocalJamState) {
	try {
		localStorage.setItem(LS_ACTIVE_JAM_KEY, JSON.stringify(state));
	} catch (error) {
		console.error("Erro ao salvar jam no localStorage:", error);
	}
}

function loadJamFromLocalStorage(): LocalJamState | null {
	try {
		const saved = localStorage.getItem(LS_ACTIVE_JAM_KEY);
		if (saved) {
			return JSON.parse(saved) as LocalJamState;
		}
	} catch (error) {
		console.error("Erro ao carregar jam do localStorage:", error);
	}
	return null;
}

function clearJamFromLocalStorage() {
	localStorage.removeItem(LS_ACTIVE_JAM_KEY);
}

function App() {
	// App state
	const [step, setStep] = useState<"setup" | "planning">("setup");
	const [config, setConfig] = useState<JamConfig>({
		duration: 48,
		teamSize: 1,
		engine: "Unity",
		theme: "",
		gameStyle: "",
	});
	const [phases, setPhases] = useState<Phase[]>(defaultPhases);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [jamStartTime, setJamStartTime] = useState<number | null>(null);
	const [timeRemaining, setTimeRemaining] = useState<number>(0);
	const [timerRunning, setTimerRunning] = useState(false);
	const [emergencyMode, setEmergencyMode] = useState(false);
	const [emergencyThreshold, setEmergencyThreshold] = useState(25);
	const [templates, setTemplates] = useState<Template[]>([]);
	const [newTaskTitle, setNewTaskTitle] = useState("");
	const [newTaskPriority, setNewTaskPriority] = useState<Priority>("important");
	const [newTaskPhase, setNewTaskPhase] = useState("");
	const [newTaskAssignee, setNewTaskAssignee] = useState("");
	const [focusMode, setFocusMode] = useState(false);
	const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
	const [newMemberName, setNewMemberName] = useState("");
	const [currentJamId, setCurrentJamId] = useState<string | null>(null);
	const [jamFinished, setJamFinished] = useState(false);
	const [aiSuggestionPrompt, setAiSuggestionPrompt] = useState("");
	const [aiSuggestions, setAiSuggestions] = useState<string>("");
	const [loadingAi, setLoadingAi] = useState(false);
	const [showAiSection, setShowAiSection] = useState(false);
	const [showTeamSection, setShowTeamSection] = useState(false);
	const [showSettingsSection, setShowSettingsSection] = useState(false);
	const [completingTask, setCompletingTask] = useState<string | null>(null);
	const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

	// Bulk import state
	const [showBulkImportDialog, setShowBulkImportDialog] = useState(false);
	const [bulkImportText, setBulkImportText] = useState("");
	const [parsedActivities, setParsedActivities] = useState<ParsedActivity[]>([]);
	const [bulkImportStep, setBulkImportStep] = useState<"input" | "preview">("input");

	// Integrations state
	const [showIntegrationsSection, setShowIntegrationsSection] = useState(false);
	const [showIntegrationsDialog, setShowIntegrationsDialog] = useState(false);
	const [integrationsTab, setIntegrationsTab] = useState<"notion" | "gcal">("notion");
	const [notionDbId, setNotionDbId] = useState("");
	const [notionDbName, setNotionDbName] = useState("");
	const [notionConnected, setNotionConnected] = useState(false);
	const [notionIntegrationKey, setNotionIntegrationKey] = useState("");
	const [notionKeyConfirmed, setNotionKeyConfirmed] = useState(false);
	const [gcalCalendarId, setGcalCalendarId] = useState("primary");
	const [gcalConnected, setGcalConnected] = useState(false);
	const [gcalCalendars, setGcalCalendars] = useState<Array<{ id: string; name: string; primary: boolean }>>([]);
	const [integrationLoading, setIntegrationLoading] = useState(false);
	const [importedGcalEvents, setImportedGcalEvents] = useState<Array<{ id: string; title: string; start: string; end?: string; description?: string }>>([]);
	const [importedNotionTasks, setImportedNotionTasks] = useState<IntegrationTask[]>([]);
	const [importedNotionDates, setImportedNotionDates] = useState<Array<{ title: string; start: string; end?: string }>>([]);

	// Initialize ORMs
	const jamOrm = JamORM.getInstance();
	const customizationOrm = CustomizationORM.getInstance();

	// Customization state
	const [customization, setCustomization] = useState<CustomizationModel | null>(null);
	const [showCustomizationDialog, setShowCustomizationDialog] = useState(false);
	const [activeJams, setActiveJams] = useState<JamModel[]>([]);
	const [showJamsDialog, setShowJamsDialog] = useState(false);
	const [showCreateJam, setShowCreateJam] = useState(false);
	const [customThemeColor, setCustomThemeColor] = useState("#18181b");
	const [customAccentColor, setCustomAccentColor] = useState("#eab308");
	const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
	const bgInputRef = useRef<HTMLInputElement>(null);
	const dbSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const isSavingRef = useRef(false);

	// Database connection state
	const [dbLoading, setDbLoading] = useState(true);
	const [dbError, setDbError] = useState(false);
	const dbRetryCountRef = useRef(0);
	const maxDbRetries = 3;

	// Initialize user data on mount with retry logic
	useEffect(() => {
		const userId = getDeviceUserId();
		initializeWithRetry(userId);
	}, []);

	const initializeWithRetry = async (userId: string) => {
		setDbLoading(true);
		setDbError(false);

		while (dbRetryCountRef.current < maxDbRetries) {
			try {
				await Promise.all([
					loadUserJams(userId),
					loadUserCustomization(userId),
				]);
				setDbLoading(false);
				setDbError(false);
				dbRetryCountRef.current = 0;
				return;
			} catch (error) {
				dbRetryCountRef.current += 1;
				console.warn(`Tentativa ${dbRetryCountRef.current}/${maxDbRetries} de conexão com banco falhou:`, error);
				if (dbRetryCountRef.current < maxDbRetries) {
					// Wait progressively longer between retries (1s, 2s, 3s)
					await new Promise(resolve => setTimeout(resolve, dbRetryCountRef.current * 1000));
				}
			}
		}

		// All retries exhausted - fall back to localStorage
		setDbLoading(false);
		setDbError(true);
		dbRetryCountRef.current = 0;

		// Try loading from localStorage as fallback
		const localJam = loadJamFromLocalStorage();
		if (localJam && localJam.jamStartTime && !localJam.jamFinished) {
			setCurrentJamId(localJam.currentJamId);
			setConfig(localJam.config);
			setPhases(localJam.phases);
			setTasks(localJam.tasks);
			setJamFinished(localJam.jamFinished);
			setJamStartTime(localJam.jamStartTime);
			setTeamMembers(localJam.teamMembers || []);
			const elapsed = Date.now() - localJam.jamStartTime;
			const totalDuration = localJam.config.duration * 3600000;
			const remaining = Math.max(0, Math.floor((totalDuration - elapsed) / 1000));
			setTimeRemaining(remaining);
			setTimerRunning(true);
			setStep("planning");
			toast.info("Jam restaurada do armazenamento local.");
		}
	};

	const retryDbConnection = () => {
		dbRetryCountRef.current = 0;
		const userId = getDeviceUserId();
		initializeWithRetry(userId);
	};

	const loadUserCustomization = async (userId: string) => {
		const customs = await customizationOrm.getCustomizationByUserId(userId);
		if (customs.length > 0) {
			setCustomization(customs[0]);
			if (customs[0].dashboard_layout) {
				setBackgroundImage(customs[0].dashboard_layout);
			}
		} else {
			// Create default customization
			const newCustom = await customizationOrm.insertCustomization([{
				user_id: userId,
				notifications_enabled: true,
			} as CustomizationModel]);
			setCustomization(newCustom[0]);
		}
	};

	const getDeviceUserId = (): string => {
		let id = localStorage.getItem("jamify-device-id");
		if (!id) {
			id = `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
			localStorage.setItem("jamify-device-id", id);
		}
		return id;
	};

	const saveCustomization = async (updates: Partial<CustomizationModel>) => {
		if (!customization) return;

		try {
			const updated = await customizationOrm.setCustomizationById(customization.id, {
				...customization,
				...updates,
			});

			if (updated.length > 0) {
				setCustomization(updated[0]);
				toast.success("Personalização salva!");
			}
		} catch (error) {
			console.error("Erro ao salvar customização:", error);
			toast.error("Erro ao salvar customização");
		}
	};

	const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			toast.error("Selecione um arquivo de imagem");
			return;
		}

		if (file.size > 2 * 1024 * 1024) {
			toast.error("Imagem muito grande. Máximo: 2MB");
			return;
		}

		const reader = new FileReader();
		reader.onload = (event) => {
			const dataUrl = event.target?.result as string;
			setBackgroundImage(dataUrl);
			saveCustomization({ dashboard_layout: dataUrl });
		};
		reader.readAsDataURL(file);
	};

	const removeBackgroundImage = () => {
		setBackgroundImage(null);
		saveCustomization({ dashboard_layout: null });
		if (bgInputRef.current) {
			bgInputRef.current.value = "";
		}
	};

	const loadUserJams = async (userId: string) => {
		const jams = await jamOrm.getJamByUserId(userId);

		// Load ALL active jams (not finished)
		const activeJamsList = jams.filter(j => j.is_active && !j.is_finished);
		setActiveJams(activeJamsList);
	};

	const refreshActiveJams = async () => {
		try {
			const userId = getDeviceUserId();
			const jams = await jamOrm.getJamByUserId(userId);
			const activeJamsList = jams.filter(j => j.is_active && !j.is_finished);
			setActiveJams(activeJamsList);
		} catch (error) {
			console.error("Erro ao atualizar lista de jams:", error);
		}
	};

	const loadJamFromDatabase = (jam: JamModel) => {
		const parsedConfig = JSON.parse(jam.config || "{}") as JamConfig;
		const parsedPhases = JSON.parse(jam.phases || "[]") as Phase[];
		const parsedTasks = JSON.parse(jam.tasks || "[]") as Task[];

		setCurrentJamId(jam.id);
		setConfig(parsedConfig);
		setPhases(parsedPhases);
		setTasks(parsedTasks);
		setJamFinished(jam.is_finished);

		if (jam.started_at) {
			const startTime = parseInt(jam.started_at);
			setJamStartTime(startTime);
			const elapsed = Date.now() - startTime;
			const totalDuration = parsedConfig.duration * 3600000;
			const remaining = Math.max(0, Math.floor((totalDuration - elapsed) / 1000));
			setTimeRemaining(remaining);
			if (!jam.is_finished) {
				setTimerRunning(true);
			}
		}

		// Sync to localStorage as backup
		saveJamToLocalStorage({
			currentJamId: jam.id,
			config: parsedConfig,
			phases: parsedPhases,
			tasks: parsedTasks,
			jamStartTime: jam.started_at ? parseInt(jam.started_at) : null,
			jamFinished: jam.is_finished,
			teamMembers: [],
		});

		setStep("planning");
	};

	const backToSetup = async () => {
		// Save current jam state before leaving - await to ensure it completes
		if (currentJamId) {
			await saveJamToDatabase();
		}

		// Reset planning state so the jam shows in "Suas Jams" instead of being the "current" one
		const savedJamId = currentJamId;
		setStep("setup");
		setTimerRunning(false);

		// Refresh the active jams list so "Suas Jams" shows updated data
		try {
			await refreshActiveJams();
			setDbError(false);
		} catch {
			// If refresh fails, manually add the current jam to activeJams from local state
			if (savedJamId && !jamFinished) {
				setActiveJams(prev => {
					if (prev.some(j => j.id === savedJamId)) return prev;
					return [...prev, {
						id: savedJamId,
						name: config.theme || "Jam Sem Título",
						config: JSON.stringify(config),
						phases: JSON.stringify(phases),
						tasks: JSON.stringify(tasks),
						is_active: true,
						is_finished: false,
						started_at: jamStartTime?.toString() || "",
						user_id: getDeviceUserId(),
					} as JamModel];
				});
			}
		}

		toast.info("Jam salva! Você pode voltar a ela a qualquer momento.");
	};

	// Load data from localStorage
	useEffect(() => {
		const savedTemplates = localStorage.getItem("jamify-templates");
		if (savedTemplates) setTemplates(JSON.parse(savedTemplates));
		// Load saved integration configs
		const savedNotion = getSavedNotionConfig();
		if (savedNotion) {
			setNotionDbId(savedNotion.databaseId);
			if (savedNotion.integrationKey) {
				setNotionIntegrationKey(savedNotion.integrationKey);
				setNotionKeyConfirmed(true);
			}
			setNotionConnected(true);
			validateNotionDatabase(savedNotion.databaseId).then(res => {
				if (res.valid) {
					setNotionDbName(res.name);
				} else {
					setNotionConnected(false);
					toast.error(res.error || "Não foi possível reconectar ao Notion. Tente reconectar manualmente.", { duration: 6000 });
				}
			}).catch(() => {
				setNotionConnected(false);
				toast.error("Erro de conexão com o Notion. Tente reconectar manualmente.", { duration: 6000 });
			});
		}
		const savedGcal = getSavedCalendarConfig();
		if (savedGcal) {
			setGcalCalendarId(savedGcal.calendarId);
			setGcalConnected(true);
		}
	}, []);

	// Save templates to localStorage
	useEffect(() => {
		localStorage.setItem("jamify-templates", JSON.stringify(templates));
	}, [templates]);

	// Apply customization colors to CSS variables
	useEffect(() => {
		if (customization) {
			const themeColor = customization.theme_color || "#18181b";
			const accentColor = customization.accent_color || "#eab308";
			setCustomThemeColor(themeColor);
			setCustomAccentColor(accentColor);
			document.documentElement.style.setProperty("--jamify-theme", themeColor);
			document.documentElement.style.setProperty("--jamify-accent", accentColor);
		}
	}, [customization]);

	// Update phases when duration changes
	useEffect(() => {
		const totalHours = config.duration;
		setPhases(
			defaultPhases.map((phase) => ({
				...phase,
				hours: Math.round((phase.percentage / 100) * totalHours * 10) / 10,
			})),
		);
	}, [config.duration]);

	// Timer logic
	useEffect(() => {
		if (!timerRunning || timeRemaining <= 0) return;

		const interval = setInterval(() => {
			setTimeRemaining((prev) => {
				const newTime = Math.max(0, prev - 1);
				const percentRemaining =
					(newTime / (config.duration * 3600)) * 100;

				// Check for emergency mode
				if (percentRemaining <= emergencyThreshold && !emergencyMode) {
					setEmergencyMode(true);
				}

				// Alert milestones
				const totalSeconds = config.duration * 3600;
				if (
					newTime === Math.floor(totalSeconds * 0.5) ||
					newTime === Math.floor(totalSeconds * 0.25) ||
					newTime === Math.floor(totalSeconds * 0.1)
				) {
					toast.warning(`${Math.round(percentRemaining)}% do tempo da jam restante!`, {
						duration: 5000,
					});
				}

				return newTime;
			});
		}, 1000);

		return () => clearInterval(interval);
	}, [timerRunning, timeRemaining, config.duration, emergencyThreshold, emergencyMode]);

	// Save jam state to localStorage immediately on every relevant change
	useEffect(() => {
		if (step === "planning" && jamStartTime) {
			saveJamToLocalStorage({
				currentJamId,
				config,
				phases,
				tasks,
				jamStartTime,
				jamFinished,
				teamMembers,
			});

			// Debounced database save (5 seconds after last change)
			if (!jamFinished) {
				if (dbSaveTimerRef.current) {
					clearTimeout(dbSaveTimerRef.current);
				}
				dbSaveTimerRef.current = setTimeout(() => {
					saveJamToDatabase();
				}, 5000);
			}
		}

		return () => {
			if (dbSaveTimerRef.current) {
				clearTimeout(dbSaveTimerRef.current);
			}
		};
	}, [currentJamId, config, phases, tasks, jamFinished, teamMembers, step, jamStartTime]);

	// Save on page unload
	useEffect(() => {
		const handleBeforeUnload = () => {
			if (step === "planning" && jamStartTime) {
				saveJamToLocalStorage({
					currentJamId,
					config,
					phases,
					tasks,
					jamStartTime,
					jamFinished,
					teamMembers,
				});
			}
		};

		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [step, currentJamId, config, phases, tasks, jamStartTime, jamFinished, teamMembers]);

	const saveJamToDatabase = async () => {
		if (isSavingRef.current) return;

		isSavingRef.current = true;
		try {
			if (currentJamId) {
				// Try to update existing jam
				const jams = await jamOrm.getJamById(currentJamId);
				if (jams.length > 0) {
					const jam = jams[0];
					await jamOrm.setJamById(currentJamId, {
						...jam,
						config: JSON.stringify(config),
						phases: JSON.stringify(phases),
						tasks: JSON.stringify(tasks),
						is_finished: jamFinished,
					});
				} else {
					// Record not found in DB - recreate it
					const newJam = await jamOrm.insertJam([{
						user_id: getDeviceUserId(),
						name: config.theme || "Jam Sem Título",
						config: JSON.stringify(config),
						phases: JSON.stringify(phases),
						tasks: JSON.stringify(tasks),
						is_active: !jamFinished,
						is_finished: jamFinished,
						started_at: jamStartTime?.toString() || Date.now().toString(),
					} as JamModel]);

					if (newJam.length > 0) {
						setCurrentJamId(newJam[0].id);
						if (!jamFinished) {
							setActiveJams(prev => [...prev.filter(j => j.id !== currentJamId), newJam[0]]);
						}
					}
				}
			} else if (jamStartTime) {
				// No DB id yet (initial DB insert failed) - try to create now
				const newJam = await jamOrm.insertJam([{
					user_id: getDeviceUserId(),
					name: config.theme || "Jam Sem Título",
					config: JSON.stringify(config),
					phases: JSON.stringify(phases),
					tasks: JSON.stringify(tasks),
					is_active: !jamFinished,
					is_finished: jamFinished,
					started_at: jamStartTime.toString(),
				} as JamModel]);

				if (newJam.length > 0) {
					setCurrentJamId(newJam[0].id);
					if (!jamFinished) {
						setActiveJams(prev => [...prev, newJam[0]]);
					}
				}
			}
		} catch (error) {
			console.error("Erro ao salvar jam no banco:", error);
			// localStorage backup is already done above, so data is safe
		} finally {
			isSavingRef.current = false;
		}
	};

	const startJam = async () => {
		const initialTasks = defaultTasks.map((task, index) => ({
			...task,
			id: `task-${index}`,
		}));
		setTasks(initialTasks);
		const startTime = Date.now();
		setJamStartTime(startTime);
		setTimeRemaining(config.duration * 3600);
		setTimerRunning(true);
		setStep("planning");
		setJamFinished(false);

		// Save to localStorage immediately so jam is never lost
		saveJamToLocalStorage({
			currentJamId: null,
			config,
			phases,
			tasks: initialTasks,
			jamStartTime: startTime,
			jamFinished: false,
			teamMembers,
		});

		// Create jam in database
		try {
			const newJam = await jamOrm.insertJam([{
				user_id: getDeviceUserId(),
				name: config.theme || "Jam Sem Título",
				config: JSON.stringify(config),
				phases: JSON.stringify(phases),
				tasks: JSON.stringify(initialTasks),
				is_active: true,
				is_finished: false,
				started_at: startTime.toString(),
			} as JamModel]);

			if (newJam.length > 0) {
				setCurrentJamId(newJam[0].id);
				// Add to activeJams so it appears in "Suas Jams"
				setActiveJams(prev => [...prev, newJam[0]]);
				// Update localStorage with the DB id
				saveJamToLocalStorage({
					currentJamId: newJam[0].id,
					config,
					phases,
					tasks: initialTasks,
					jamStartTime: startTime,
					jamFinished: false,
					teamMembers,
				});
			}
		} catch (error) {
			console.error("Erro ao criar jam no banco:", error);
			// Create a local-only entry so it appears in "Suas Jams" even without DB
			const localId = `local-${startTime}`;
			setCurrentJamId(localId);
			setActiveJams(prev => [...prev, {
				id: localId,
				name: config.theme || "Jam Sem Título",
				config: JSON.stringify(config),
				phases: JSON.stringify(phases),
				tasks: JSON.stringify(initialTasks),
				is_active: true,
				is_finished: false,
				started_at: startTime.toString(),
				user_id: getDeviceUserId(),
			} as JamModel]);
			saveJamToLocalStorage({
				currentJamId: localId,
				config,
				phases,
				tasks: initialTasks,
				jamStartTime: startTime,
				jamFinished: false,
				teamMembers,
			});
			toast.warning("Jam salva localmente. A sincronização com o servidor será tentada automaticamente.");
		}

		// Request notification permission
		if ("Notification" in window && Notification.permission === "default") {
			Notification.requestPermission();
		}
	};

	const toggleTimer = () => {
		setTimerRunning(!timerRunning);
	};

	const adjustPhaseHours = (index: number, hours: number) => {
		const newPhases = [...phases];
		newPhases[index].hours = hours;
		setPhases(newPhases);
	};

	const toggleTask = (taskId: string) => {
		const task = tasks.find(t => t.id === taskId);
		if (task && !task.completed) {
			setCompletingTask(taskId);
			setTimeout(() => {
				setCompletingTask(null);
				toast.success(`Tarefa concluída: ${task.title}`, {
					duration: 3000,
				});
			}, 600);
		}
		setTasks(
			tasks.map((task) =>
				task.id === taskId ? { ...task, completed: !task.completed, status: task.completed ? "todo" : "done" } : task,
			),
		);
	};

	const updateTaskStatus = (taskId: string, newStatus: TaskStatus) => {
		const task = tasks.find(t => t.id === taskId);
		if (!task) return;
		const completed = newStatus === "done";
		if (newStatus === "done" && !task.completed) {
			setCompletingTask(taskId);
			setTimeout(() => {
				setCompletingTask(null);
				toast.success(`Tarefa concluída: ${task.title}`, { duration: 3000 });
			}, 600);
		}
		setTasks(
			tasks.map((t) =>
				t.id === taskId ? { ...t, status: newStatus, completed } : t,
			),
		);
	};

	const updateTaskNotes = (taskId: string, notes: string) => {
		setTasks(
			tasks.map((t) =>
				t.id === taskId ? { ...t, notes } : t,
			),
		);
	};

	const updateTaskDescription = (taskId: string, description: string) => {
		setTasks(
			tasks.map((t) =>
				t.id === taskId ? { ...t, description } : t,
			),
		);
	};

	const addTask = () => {
		if (!newTaskTitle.trim()) return;
		const newTask: Task = {
			id: `task-${Date.now()}`,
			title: newTaskTitle,
			priority: newTaskPriority,
			completed: false,
			status: "todo",
			phase: newTaskPhase || phases[0].name,
			assignee: newTaskAssignee || undefined,
		};
		setTasks([...tasks, newTask]);
		setNewTaskTitle("");
		setNewTaskAssignee("");
		toast.success("Tarefa adicionada com sucesso!");
	};

	const handleBulkAnalyze = () => {
		if (!bulkImportText.trim()) {
			toast.error("Cole ou digite a lista de atividades");
			return;
		}
		const parsed = parseActivitiesList(bulkImportText, phases);
		if (parsed.length === 0) {
			toast.error("Nenhuma atividade identificada. Verifique o formato da lista.");
			return;
		}
		setParsedActivities(parsed);
		setBulkImportStep("preview");
		toast.success(`${parsed.length} atividades identificadas!`);
	};

	const handleBulkImportConfirm = () => {
		const newTasks: Task[] = parsedActivities.map((activity, i) => ({
			id: `bulk-${Date.now()}-${i}`,
			title: activity.title,
			priority: activity.priority,
			completed: false,
			status: "todo" as TaskStatus,
			phase: activity.phase,
		}));
		setTasks((prev) => [...prev, ...newTasks]);
		setShowBulkImportDialog(false);
		setBulkImportText("");
		setParsedActivities([]);
		setBulkImportStep("input");
		toast.success(`${newTasks.length} tarefas adicionadas automaticamente!`);
	};

	const handleBulkImportCancel = () => {
		setShowBulkImportDialog(false);
		setBulkImportText("");
		setParsedActivities([]);
		setBulkImportStep("input");
	};

	const updateParsedActivityPriority = (index: number, priority: Priority) => {
		setParsedActivities((prev) =>
			prev.map((a, i) => {
				if (i !== index) return a;
				const priorityLabel = priority === "essential" ? "Essencial" : priority === "important" ? "Importante" : "Extra";
				const timeStr = a.estimatedMinutes >= 60
					? `${Math.floor(a.estimatedMinutes / 60)}h${a.estimatedMinutes % 60 > 0 ? `${a.estimatedMinutes % 60}min` : ""}`
					: `${a.estimatedMinutes}min`;
				return { ...a, priority, reasoning: `${priorityLabel} | ~${timeStr} | ${a.phase}` };
			})
		);
	};

	const updateParsedActivityPhase = (index: number, phase: string) => {
		setParsedActivities((prev) =>
			prev.map((a, i) => {
				if (i !== index) return a;
				const priorityLabel = a.priority === "essential" ? "Essencial" : a.priority === "important" ? "Importante" : "Extra";
				const timeStr = a.estimatedMinutes >= 60
					? `${Math.floor(a.estimatedMinutes / 60)}h${a.estimatedMinutes % 60 > 0 ? `${a.estimatedMinutes % 60}min` : ""}`
					: `${a.estimatedMinutes}min`;
				return { ...a, phase, reasoning: `${priorityLabel} | ~${timeStr} | ${phase}` };
			})
		);
	};

	const removeParsedActivity = (index: number) => {
		setParsedActivities((prev) => prev.filter((_, i) => i !== index));
	};

	const deleteTask = (taskId: string) => {
		setTasks(tasks.filter((task) => task.id !== taskId));
	};

	const updateTaskAssignee = (taskId: string, assignee: string) => {
		setTasks(
			tasks.map((task) =>
				task.id === taskId ? { ...task, assignee: assignee || undefined } : task,
			),
		);
	};

	const addTeamMember = () => {
		if (!newMemberName.trim()) return;
		const newMember: TeamMember = {
			id: `member-${Date.now()}`,
			name: newMemberName,
		};
		setTeamMembers([...teamMembers, newMember]);
		setNewMemberName("");
	};

	const removeTeamMember = (memberId: string) => {
		setTeamMembers(teamMembers.filter(m => m.id !== memberId));
		setTasks(tasks.map(task => {
			const member = teamMembers.find(m => m.id === memberId);
			if (task.assignee === member?.name) {
				return { ...task, assignee: undefined };
			}
			return task;
		}));
	};

	const saveTemplate = () => {
		const template: Template = {
			id: `template-${Date.now()}`,
			name: `${config.engine} - ${config.duration}h`,
			config,
			phases,
			createdAt: Date.now(),
		};
		setTemplates([...templates, template]);
	};

	const loadTemplate = (template: Template) => {
		setConfig(template.config);
		setPhases(template.phases);
	};

	const endJam = async () => {
		if (!jamStartTime || jamFinished) return;

		setJamFinished(true);
		setTimerRunning(false);

		// Clear active jam from localStorage since it's now finished
		clearJamFromLocalStorage();

		if (currentJamId) {
			try {
				const jams = await jamOrm.getJamById(currentJamId);
				if (jams.length > 0) {
					const jam = jams[0];
					await jamOrm.setJamById(currentJamId, {
						...jam,
						is_active: false,
						is_finished: true,
						finished_at: Date.now().toString(),
						config: JSON.stringify(config),
						phases: JSON.stringify(phases),
						tasks: JSON.stringify(tasks),
					});
				}
				// Remove finished jam from activeJams list
				setActiveJams(prev => prev.filter(j => j.id !== currentJamId));
			} catch (error) {
				console.error("Erro ao finalizar jam:", error);
				toast.error("Erro ao salvar finalização no servidor.");
			}
		}

		const completionRate = Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100);
		toast.success(`Jam finalizada! ${completionRate}% de conclusão. Você pode voltar a ela a qualquer momento.`, {
			duration: 5000,
		});
	};

	const loadFinishedJam = async (historyId: string) => {
		try {
			const jams = await jamOrm.getJamByUserId(getDeviceUserId());
			const jam = jams.find(j => j.id === historyId);

			if (jam) {
				loadJamFromDatabase(jam);
			}
		} catch (error) {
			console.error("Erro ao carregar jam:", error);
		}
	};

	const getAiSuggestions = async () => {
		if (!aiSuggestionPrompt.trim()) {
			toast.error("Por favor, descreva o que você precisa");
			return;
		}

		setLoadingAi(true);

		try {
			await new Promise(resolve => setTimeout(resolve, 1500));

			const suggestions = `Sugestões para: "${aiSuggestionPrompt}"

1. Comece com uma mecânica central simples e testável
2. Crie protótipos rápidos para validar a jogabilidade
3. Priorize feedback visual e sonoro para melhorar a experiência
4. Mantenha o escopo pequeno e polido ao invés de grande e inacabado
5. Teste frequentemente para identificar problemas cedo

Considere adicionar estas tarefas ao seu plano:
- Implementar a mecânica principal
- Criar um ciclo de feedback para o jogador
- Adicionar efeitos visuais básicos
- Testar com outras pessoas do time`;

			setAiSuggestions(suggestions);
		} catch (error) {
			console.error("Erro ao obter sugestões:", error);
			setAiSuggestions("Erro ao obter sugestões. Tente novamente.");
		} finally {
			setLoadingAi(false);
		}
	};

	const exportToPDF = useCallback(() => {
		const content = `
Jamify - Planejamento de Game Jam
===================================

Configuração:
- Duração: ${config.duration} horas
- Tamanho da Equipe: ${config.teamSize}
- Engine: ${config.engine}
- Tema: ${config.theme}
- Estilo de Jogo: ${config.gameStyle}

Membros do Time:
${teamMembers.map(m => `- ${m.name}`).join("\n")}

Cronograma:
${phases.map((p) => `- ${p.name}: ${p.hours}h (${p.percentage}%)`).join("\n")}

Tarefas:
${tasks
	.map(
		(t) =>
			`[${t.completed ? "x" : " "}] ${t.title} (${t.priority.toUpperCase()}) - ${t.phase}${t.assignee ? ` - Atribuído a: ${t.assignee}` : ""}`,
	)
	.join("\n")}

Progresso:
- Total de Tarefas: ${tasks.length}
- Concluídas: ${tasks.filter((t) => t.completed).length}
- Taxa de Conclusão: ${Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)}%
		`;

		const blob = new Blob([content], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "plano-jamify.txt";
		a.click();
		URL.revokeObjectURL(url);
	}, [config, phases, tasks, teamMembers]);

	// ========================
	// Integration Handlers
	// ========================

	const connectNotion = async () => {
		if (!notionDbId.trim()) {
			toast.error("Insira o link ou ID do banco de dados do Notion");
			return;
		}
		const extractedId = extractNotionDatabaseId(notionDbId);
		if (!extractedId) {
			toast.error("Formato inválido. Cole o link completo do Notion ou o ID do database (UUID).");
			return;
		}
		setNotionDbId(extractedId);
		setIntegrationLoading(true);
		try {
			const result = await validateNotionDatabase(extractedId);
			if (result.valid) {
				setNotionConnected(true);
				setNotionDbName(result.name);
				saveNotionConfig({ databaseId: extractedId, integrationKey: notionIntegrationKey || undefined });
				toast.success(`Conectado ao Notion: ${result.name}`);
			} else {
				toast.error(result.error || "Não foi possível validar o banco de dados.", {
					duration: 8000,
				});
			}
		} catch (error) {
			toast.error("Falha ao conectar com o Notion. Verifique se o database foi compartilhado com a integração.", {
				duration: 8000,
			});
		} finally {
			setIntegrationLoading(false);
		}
	};

	const disconnectNotion = () => {
		setNotionConnected(false);
		setNotionDbId("");
		setNotionDbName("");
		setNotionIntegrationKey("");
		setNotionKeyConfirmed(false);
		clearNotionConfig();
		setImportedNotionTasks([]);
		setImportedNotionDates([]);
		toast.info("Notion desconectado");
	};

	const handleExportTasksToNotion = async () => {
		if (!notionConnected) { toast.error("Conecte ao Notion primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const integrationTasks: IntegrationTask[] = tasks.map(t => ({
				id: t.id, title: t.title, priority: t.priority,
				completed: t.completed, phase: t.phase, assignee: t.assignee,
			}));
			const result = await exportTasksToNotion(notionDbId, integrationTasks);
			if (result.errors.length > 0) {
				toast.warning(`Exportadas ${result.exported} tarefas. ${result.errors.length} erros.`);
			} else {
				toast.success(`${result.exported} tarefas exportadas para o Notion!`);
			}
		} catch (error) {
			toast.error("Erro ao exportar tarefas para o Notion");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const handleExportPhasesToNotion = async () => {
		if (!notionConnected) { toast.error("Conecte ao Notion primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const result = await exportPhasesToNotion(notionDbId, phases, config.theme || "Game Jam", jamStartTime);
			if (result.errors.length > 0) {
				toast.warning(`Exportadas ${result.exported} fases. ${result.errors.length} erros.`);
			} else {
				toast.success(`${result.exported} fases exportadas para o Notion!`);
			}
		} catch (error) {
			toast.error("Erro ao exportar fases para o Notion");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const handleImportFromNotion = async () => {
		if (!notionConnected) { toast.error("Conecte ao Notion primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const [taskResult, dateResult] = await Promise.all([
				importTasksFromNotion(notionDbId),
				importDatesFromNotion(notionDbId),
			]);
			setImportedNotionTasks(taskResult.tasks);
			setImportedNotionDates(dateResult.events);
			const totalImported = taskResult.tasks.length + dateResult.events.length;
			if (totalImported > 0) {
				toast.success(`Importados ${taskResult.tasks.length} tarefas e ${dateResult.events.length} datas do Notion`);
			} else {
				toast.info("Nenhum dado encontrado no banco de dados do Notion");
			}
		} catch (error) {
			toast.error("Erro ao importar do Notion");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const addImportedNotionTasksToJam = () => {
		const newTasks: Task[] = importedNotionTasks.map(t => ({
			id: `imported-${Date.now()}-${Math.random().toString(36).slice(2)}`,
			title: t.title,
			priority: (t.priority === "essential" || t.priority === "important" || t.priority === "extra" ? t.priority : "important") as Priority,
			completed: t.completed,
			status: (t.completed ? "done" : "todo") as TaskStatus,
			phase: phases.some(p => p.name === t.phase) ? t.phase : phases[0]?.name || "Desenvolvimento Principal",
			assignee: t.assignee,
		}));
		setTasks(prev => [...prev, ...newTasks]);
		setImportedNotionTasks([]);
		toast.success(`${newTasks.length} tarefas adicionadas a jam!`);
	};

	const connectGoogleCalendar = async () => {
		setIntegrationLoading(true);
		try {
			const result = await listGoogleCalendars();
			if (result.errors.length > 0) {
				toast.error(`Erro: ${result.errors[0]}`);
			} else {
				setGcalCalendars(result.calendars);
				setGcalConnected(true);
				saveCalendarConfig({ calendarId: gcalCalendarId });
				const primary = result.calendars.find(c => c.primary);
				if (primary) setGcalCalendarId(primary.id);
				toast.success(`Google Calendar conectado! ${result.calendars.length} calendários encontrados`);
			}
		} catch (error) {
			toast.error("Falha ao conectar com o Google Calendar");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const disconnectGoogleCalendar = () => {
		setGcalConnected(false);
		setGcalCalendars([]);
		setGcalCalendarId("primary");
		clearCalendarConfig();
		setImportedGcalEvents([]);
		toast.info("Google Calendar desconectado");
	};

	const handleExportPhasesToGCal = async () => {
		if (!gcalConnected) { toast.error("Conecte ao Google Calendar primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const result = await exportPhasesToGoogleCalendar(gcalCalendarId, phases, config.theme || "Game Jam", jamStartTime);
			if (result.errors.length > 0) {
				toast.warning(`Exportadas ${result.exported} fases. ${result.errors.length} erros.`);
			} else {
				toast.success(`${result.exported} fases exportadas para o Google Calendar!`);
			}
		} catch (error) {
			toast.error("Erro ao exportar para o Google Calendar");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const handleExportTasksToGCal = async () => {
		if (!gcalConnected) { toast.error("Conecte ao Google Calendar primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const integrationTasks: IntegrationTask[] = tasks.map(t => ({
				id: t.id, title: t.title, priority: t.priority,
				completed: t.completed, phase: t.phase, assignee: t.assignee,
			}));
			const result = await exportTaskDeadlinesToGoogleCalendar(gcalCalendarId, integrationTasks, phases, config.theme || "Game Jam", jamStartTime);
			if (result.errors.length > 0) {
				toast.warning(`Exportadas ${result.exported} tarefas. ${result.errors.length} erros.`);
			} else {
				toast.success(`${result.exported} tarefas exportadas para o Google Calendar!`);
			}
		} catch (error) {
			toast.error("Erro ao exportar tarefas para o Google Calendar");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const handleImportFromGCal = async () => {
		if (!gcalConnected) { toast.error("Conecte ao Google Calendar primeiro"); return; }
		setIntegrationLoading(true);
		try {
			const result = await importEventsFromGoogleCalendar(gcalCalendarId);
			if (result.errors.length > 0) {
				toast.error(`Erro: ${result.errors[0]}`);
			} else {
				setImportedGcalEvents(result.events);
				toast.success(`${result.events.length} eventos importados do Google Calendar`);
			}
		} catch (error) {
			toast.error("Erro ao importar do Google Calendar");
		} finally {
			setIntegrationLoading(false);
		}
	};

	const addGcalEventsAsPhases = () => {
		const newPhases: Array<{ name: string; start: Date; end: Date }> = [];
		for (const event of importedGcalEvents) {
			if (event.start) {
				const start = new Date(event.start);
				const end = event.end ? new Date(event.end) : new Date(start.getTime() + 3600000);
				newPhases.push({ name: event.title, start, end });
			}
		}
		if (newPhases.length > 0) {
			const totalJamHours = config.duration;
			const newPhasesConverted: Phase[] = newPhases.map(p => {
				const hours = Math.max(0.5, Math.round((p.end.getTime() - p.start.getTime()) / 3600000 * 2) / 2);
				return { name: p.name, hours, percentage: Math.round((hours / totalJamHours) * 100) };
			});
			setPhases(prev => [...prev, ...newPhasesConverted]);
			setImportedGcalEvents([]);
			toast.success(`${newPhasesConverted.length} eventos adicionados como fases!`);
		}
	};

	const formatTime = (seconds: number): string => {
		const hours = Math.floor(seconds / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		const secs = seconds % 60;
		return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
	};

	const getPriorityColor = (
		priority: Priority,
	): "default" | "destructive" | "outline" | "secondary" => {
		switch (priority) {
			case "essential":
				return "destructive";
			case "important":
				return "default";
			case "extra":
				return "secondary";
		}
	};

	const visibleTasks = emergencyMode
		? tasks.filter((t) => t.priority !== "extra")
		: tasks;

	const completedTasks = visibleTasks.filter((t) => t.completed).length;
	const totalTasks = visibleTasks.length;
	const completionPercentage =
		totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
	const timeProgress =
		((config.duration * 3600 - timeRemaining) / (config.duration * 3600)) * 100;

	const currentPhaseIndex = Math.min(
		Math.floor((timeProgress / 100) * phases.length),
		phases.length - 1,
	);

	const accentStyle = customization?.accent_color
		? { backgroundColor: customization.accent_color, color: "#000" }
		: undefined;

	const getBackgroundStyle = (): React.CSSProperties => {
		const themeColor = customization?.theme_color || "#18181b";
		if (backgroundImage) {
			return {
				backgroundImage: `linear-gradient(135deg, ${themeColor}e6, ${themeColor}cc), url(${backgroundImage})`,
				backgroundSize: "cover",
				backgroundPosition: "center",
				backgroundAttachment: "fixed",
			};
		}
		return {
			background: `linear-gradient(135deg, ${themeColor}, ${themeColor}dd, ${themeColor})`,
		};
	};

	// Customization dialog content (reusable for both setup and planning pages)
	const renderCustomizationContent = () => (
		<div className="space-y-5">
			{/* Accent Color */}
			<div className="space-y-3">
				<Label className="text-sm font-medium text-zinc-900">Cor de Destaque</Label>
				<div className="grid grid-cols-4 gap-2">
					{PRESET_ACCENT_COLORS.map((color) => (
						<button
							key={color.value}
							onClick={() => saveCustomization({ accent_color: color.value })}
							className={cn(
								"group relative flex flex-col items-center gap-1.5 rounded-lg border p-2 transition-all hover:scale-105",
								(customization?.accent_color || "#eab308") === color.value
									? "border-zinc-900 shadow-lg"
									: "border-zinc-200 hover:border-zinc-400"
							)}
							style={{
								backgroundColor: (customization?.accent_color || "#eab308") === color.value
									? `${color.value}15`
									: "transparent",
							}}
						>
							<div
								className="size-7 rounded-full shadow-inner ring-1 ring-zinc-200"
								style={{ backgroundColor: color.value }}
							/>
							{(customization?.accent_color || "#eab308") === color.value && (
								<div className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-zinc-900">
									<Check className="size-3 text-white" />
								</div>
							)}
							<span className="text-[10px] text-zinc-500">{color.name}</span>
						</button>
					))}
				</div>
				<div className="flex items-center gap-2 pt-1">
					<Label htmlFor="custom-accent-input" className="text-xs text-zinc-400 shrink-0">Cor personalizada:</Label>
					<div className="flex items-center gap-2 flex-1">
						<input
							id="custom-accent-input"
							type="color"
							value={customization?.accent_color || "#eab308"}
							onChange={(e) => saveCustomization({ accent_color: e.target.value })}
							className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
						/>
						<span className="text-xs text-zinc-500 font-mono">{customization?.accent_color || "#eab308"}</span>
					</div>
				</div>
			</div>

			{/* Theme Color */}
			<div className="space-y-3">
				<Label className="text-sm font-medium text-zinc-900">Cor do Tema (Fundo)</Label>
				<div className="grid grid-cols-3 gap-2">
					{PRESET_THEME_COLORS.map((color) => (
						<button
							key={color.value}
							onClick={() => saveCustomization({ theme_color: color.value })}
							className={cn(
								"group relative flex items-center gap-2 rounded-lg border p-2.5 transition-all",
								(customization?.theme_color || "#18181b") === color.value
									? "border-zinc-900 shadow-lg"
									: "border-zinc-200 hover:border-zinc-400"
							)}
							style={{
								backgroundColor: (customization?.theme_color || "#18181b") === color.value
									? `${color.value}40`
									: "transparent",
							}}
						>
							<div
								className="size-6 rounded-md shadow-inner ring-1 ring-zinc-300"
								style={{ backgroundColor: color.value }}
							/>
							{(customization?.theme_color || "#18181b") === color.value && (
								<div className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-zinc-900">
									<Check className="size-3 text-white" />
								</div>
							)}
							<span className="text-xs text-zinc-600">{color.name}</span>
						</button>
					))}
				</div>
				<div className="flex items-center gap-2 pt-1">
					<Label htmlFor="custom-theme-input" className="text-xs text-zinc-400 shrink-0">Cor personalizada:</Label>
					<div className="flex items-center gap-2 flex-1">
						<input
							id="custom-theme-input"
							type="color"
							value={customization?.theme_color || "#18181b"}
							onChange={(e) => saveCustomization({ theme_color: e.target.value })}
							className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
						/>
						<span className="text-xs text-zinc-500 font-mono">{customization?.theme_color || "#18181b"}</span>
					</div>
				</div>
			</div>

			{/* Background Image */}
			<div className="space-y-3">
				<Label className="text-sm font-medium text-zinc-900">Imagem de Fundo</Label>
				<input
					ref={bgInputRef}
					type="file"
					accept="image/*"
					onChange={handleBackgroundUpload}
					className="hidden"
					id="bg-upload"
				/>
				{backgroundImage ? (
					<div className="space-y-2">
						<div
							className="relative h-24 w-full rounded-lg overflow-hidden ring-1 ring-zinc-300"
							style={{
								backgroundImage: `url(${backgroundImage})`,
								backgroundSize: "cover",
								backgroundPosition: "center",
							}}
						>
							<div className="absolute inset-0 bg-black/30 flex items-center justify-center gap-2">
								<Button
									size="sm"
									variant="secondary"
									onClick={() => bgInputRef.current?.click()}
									className="h-7 text-xs"
								>
									<ImageIcon className="mr-1 size-3" />
									Trocar
								</Button>
								<Button
									size="sm"
									variant="destructive"
									onClick={removeBackgroundImage}
									className="h-7 text-xs"
								>
									<X className="mr-1 size-3" />
									Remover
								</Button>
							</div>
						</div>
					</div>
				) : (
					<button
						onClick={() => bgInputRef.current?.click()}
						className="w-full rounded-lg border border-dashed border-zinc-300 p-4 text-center transition-colors hover:border-zinc-400 hover:bg-zinc-50"
					>
						<ImageIcon className="size-6 mx-auto mb-1.5 text-zinc-500" />
						<p className="text-xs text-zinc-400">Clique para selecionar uma imagem</p>
						<p className="text-[10px] text-zinc-600 mt-0.5">JPG, PNG ou WebP (max 2MB)</p>
					</button>
				)}
			</div>

			{/* Notifications */}
			<div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3">
				<Label htmlFor="notif-toggle" className="cursor-pointer text-sm text-zinc-900">Notificações In-App</Label>
				<Checkbox
					id="notif-toggle"
					checked={customization?.notifications_enabled ?? true}
					onCheckedChange={(checked) => saveCustomization({ notifications_enabled: checked === true })}
				/>
			</div>
		</div>
	);

	if (step === "setup") {
		return (
			<div
				className="min-h-screen p-4 md:p-8"
				style={getBackgroundStyle()}
			>
				<div className="mx-auto max-w-4xl">
					<div className="mb-8 text-center">
						<div className="mb-3 flex justify-center">
							<img
								src={jamifyLogo}
								alt="Jamify Logo"
								className="size-16 rounded-xl object-contain"
							/>
						</div>
						<h1 className="mb-2 text-4xl font-bold text-white">
							Jamify
						</h1>
						<p className="text-zinc-400">
							Planeje sua game jam com precisão e confiança
						</p>
						<div className="mt-4 flex items-center justify-center">
							<Button variant="outline" size="sm" onClick={() => setShowCustomizationDialog(true)} className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent">
								<Palette className="mr-2 size-4" />
								Personalizar
							</Button>
						</div>
					</div>

					{/* Active Jams Section */}
					<div className="mb-6">
						<div className="flex items-center justify-between mb-4">
							<h2 className="text-lg font-semibold text-white flex items-center gap-2">
								<PlayCircle className="size-5" style={{ color: customAccentColor }} />
								Suas Jams
							</h2>
							<Button
								size="sm"
								onClick={() => setShowCreateJam(!showCreateJam)}
								style={accentStyle || undefined}
								className={!accentStyle ? "bg-yellow-500 hover:bg-yellow-600 text-black" : "hover:opacity-90"}
							>
								{showCreateJam ? (
									<>
										<X className="mr-2 size-4" />
										Cancelar
									</>
								) : (
									<>
										<Plus className="mr-2 size-4" />
										Nova Jam
									</>
								)}
							</Button>
						</div>

						{dbLoading ? (
						<Card className="border-dashed border-white/10 bg-white/5 backdrop-blur-sm">
							<CardContent className="py-10 text-center">
								<Loader2 className="size-8 mx-auto mb-3 animate-spin text-zinc-400" />
								<p className="text-zinc-400 mb-1">Carregando suas jams...</p>
								<p className="text-sm text-zinc-500">Conectando ao banco de dados</p>
							</CardContent>
						</Card>
					) : dbError ? (
						<Card className="border-dashed border-yellow-500/30 bg-yellow-500/5 backdrop-blur-sm">
							<CardContent className="py-8 text-center">
								<AlertTriangle className="size-8 mx-auto mb-3 text-yellow-500" />
								<p className="text-zinc-300 mb-1">Não foi possível conectar ao banco de dados</p>
								<p className="text-sm text-zinc-500 mb-4">Suas jams salvas podem não estar visíveis</p>
								<Button
									size="sm"
									onClick={retryDbConnection}
									style={accentStyle || undefined}
									className={!accentStyle ? "bg-yellow-500 hover:bg-yellow-600 text-black" : "hover:opacity-90"}
								>
									<Loader2 className="mr-2 size-4" />
									Tentar novamente
								</Button>
							</CardContent>
						</Card>
					) : activeJams.length > 0 ? (
							<div className="grid gap-3 md:grid-cols-2">
								{activeJams.map((jam) => {
									const jamConfig = JSON.parse(jam.config || "{}") as JamConfig;
									const jamTasks = JSON.parse(jam.tasks || "[]") as Task[];
									const done = jamTasks.filter((t) => t.completed).length;
									const total = jamTasks.length;
									const pct = total > 0 ? Math.round((done / total) * 100) : 0;
									const startedDate = jam.started_at ? new Date(parseInt(jam.started_at)) : null;
									const elapsed = jam.started_at ? Date.now() - parseInt(jam.started_at) : 0;
									const totalDuration = jamConfig.duration * 3600000;
									const timeLeftPct = Math.max(0, Math.round(((totalDuration - elapsed) / totalDuration) * 100));

									return (
										<Card
											key={jam.id}
											className="group cursor-pointer transition-all hover:shadow-lg border-white/10 bg-white/10 backdrop-blur-sm hover:bg-white/15"
											onClick={() => {
												loadJamFromDatabase(jam);
											}}
										>
											<CardContent className="p-4">
												<div className="flex items-start justify-between mb-3">
													<div className="min-w-0 flex-1">
														<h3 className="font-semibold text-white truncate text-base">{jam.name}</h3>
														<p className="text-sm text-zinc-400">
															{jamConfig.duration}h &middot; {jamConfig.engine}
														</p>
													</div>
													<Badge
														variant={timeLeftPct > 25 ? "outline" : "destructive"}
														className={timeLeftPct > 25 ? "ml-2 shrink-0 border-white/20 text-zinc-300" : "ml-2 shrink-0"}
													>
														{timeLeftPct}% tempo
													</Badge>
												</div>
												<div className="space-y-2">
													<div className="flex justify-between text-xs text-zinc-400">
														<span>Progresso: {done}/{total} tarefas</span>
														<span className="font-medium text-zinc-300">{pct}%</span>
													</div>
													<div className="h-1.5 w-full rounded-full bg-white/10">
														<div
															className="h-full rounded-full transition-all"
															style={{
																width: `${pct}%`,
																backgroundColor: customAccentColor,
															}}
														/>
													</div>
												</div>
												{startedDate && (
													<p className="text-xs text-zinc-400 mt-2">
														Iniciada em {startedDate.toLocaleDateString('pt-BR')} às {startedDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
													</p>
												)}
												<div className="mt-3 text-xs opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: customAccentColor }}>
													Clique para continuar &rarr;
												</div>
											</CardContent>
										</Card>
									);
								})}
							</div>
						) : !showCreateJam ? (
							<Card className="border-dashed border-white/10 bg-white/5 backdrop-blur-sm">
								<CardContent className="py-10 text-center">
									<Zap className="size-10 mx-auto mb-3" style={{ color: customAccentColor, opacity: 0.5 }} />
									<p className="text-zinc-400 mb-1">Nenhuma jam ativa</p>
									<p className="text-sm text-zinc-500">Clique em "Nova Jam" para comecar a planejar</p>
								</CardContent>
							</Card>
						) : null}
					</div>

					{/* Create Jam Section */}
					{showCreateJam && (
						<div className="space-y-4">
							<Tabs defaultValue="config" className="w-full">
								<TabsList className="grid w-full grid-cols-2 bg-zinc-100">
									<TabsTrigger value="config">Configuração</TabsTrigger>
									<TabsTrigger value="templates">Modelos</TabsTrigger>
								</TabsList>

								<TabsContent value="config">
									<Card className="border-zinc-200 bg-white">
										<CardHeader>
											<CardTitle className="text-zinc-900">Configuração da Jam</CardTitle>
											<CardDescription>
												Configure os parâmetros da sua game jam para gerar seu plano personalizado
											</CardDescription>
										</CardHeader>
										<CardContent className="space-y-6">
											<div className="grid gap-6 md:grid-cols-2">
												<div className="space-y-2">
													<Label htmlFor="duration" className="text-zinc-600">Duração da Jam (horas)</Label>
													<Select
														value={config.duration.toString()}
														onValueChange={(value) =>
															setConfig({ ...config, duration: parseInt(value) })
														}
													>
														<SelectTrigger id="duration">
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="24">24 horas</SelectItem>
															<SelectItem value="48">48 horas</SelectItem>
															<SelectItem value="72">72 horas</SelectItem>
															<SelectItem value="12">12 horas (Personalizado)</SelectItem>
															<SelectItem value="36">36 horas (Personalizado)</SelectItem>
															<SelectItem value="96">96 horas (Personalizado)</SelectItem>
														</SelectContent>
													</Select>
												</div>

												<div className="space-y-2">
													<Label htmlFor="teamSize" className="text-zinc-600">Tamanho da Equipe</Label>
													<Input
														id="teamSize"
														type="number"
														min="1"
														max="20"
														value={config.teamSize}
														onChange={(e) =>
															setConfig({
																...config,
																teamSize: parseInt(e.target.value) || 1,
															})
														}
													/>
												</div>

												<div className="space-y-2">
													<Label htmlFor="engine" className="text-zinc-600">Engine de Jogo</Label>
													<Select
														value={config.engine}
														onValueChange={(value) =>
															setConfig({ ...config, engine: value as GameEngine })
														}
													>
														<SelectTrigger id="engine">
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="Unity">Unity</SelectItem>
															<SelectItem value="Unreal">Unreal Engine</SelectItem>
															<SelectItem value="GameMaker">GameMaker</SelectItem>
															<SelectItem value="Godot">Godot</SelectItem>
															<SelectItem value="Custom">Personalizada/Outra</SelectItem>
														</SelectContent>
													</Select>
												</div>

												<div className="space-y-2">
													<Label htmlFor="theme" className="text-zinc-600">Tema da Jam</Label>
													<Input
														id="theme"
														placeholder="ex: 'Voltar no Tempo'"
														value={config.theme}
														onChange={(e) =>
															setConfig({ ...config, theme: e.target.value })
														}
													/>
												</div>

												<div className="space-y-2 md:col-span-2">
													<Label htmlFor="gameStyle" className="text-zinc-600">Estilo de Jogo</Label>
													<Input
														id="gameStyle"
														placeholder="ex: 'Plataforma 2D', 'Puzzle 3D', etc."
														value={config.gameStyle}
														onChange={(e) =>
															setConfig({ ...config, gameStyle: e.target.value })
														}
													/>
												</div>
											</div>

											<div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
												<div className="flex items-center justify-between">
													<h3 className="font-semibold text-zinc-900">Prévia do Cronograma</h3>
													<Badge variant="outline" className="border-zinc-300 text-zinc-600">
														{config.duration}h total
													</Badge>
												</div>
												<div className="space-y-3">
													{phases.map((phase) => (
														<div key={phase.name} className="space-y-1">
															<div className="flex justify-between text-sm">
																<span className="text-zinc-600">{phase.name}</span>
																<span className="text-zinc-500">
																	{phase.hours}h
																</span>
															</div>
															<Progress
																value={phase.percentage}
																className="h-2"
															/>
														</div>
													))}
												</div>
											</div>

											<div className="flex gap-2">
												<Button onClick={() => startJam()} className="flex-1" size="lg">
													<PlayCircle className="mr-2 size-5" />
													Iniciar Game Jam
												</Button>
												<Button
													onClick={saveTemplate}
													variant="outline"
													size="lg"
													className="border-zinc-300 text-zinc-700 hover:bg-zinc-100"
												>
													<Save className="mr-2 size-5" />
													Salvar Modelo
												</Button>
											</div>
										</CardContent>
									</Card>
								</TabsContent>

								<TabsContent value="templates">
									<div className="space-y-4">
										<Card className="border-zinc-200 bg-white">
											<CardHeader>
												<CardTitle className="text-zinc-900">Modelos Salvos</CardTitle>
												<CardDescription>
													Carregue rapidamente configurações salvas anteriormente
												</CardDescription>
											</CardHeader>
											<CardContent>
												{templates.length === 0 ? (
													<p className="text-center text-zinc-500 py-8">
														Nenhum modelo salvo ainda
													</p>
												) : (
													<div className="space-y-2">
														{templates.map((template) => (
															<div
																key={template.id}
																className="flex items-center justify-between rounded-lg border border-zinc-200 p-3"
															>
																<div>
																	<p className="font-medium text-zinc-900">{template.name}</p>
																	<p className="text-sm text-zinc-400">
																		{template.config.duration}h &middot;{" "}
																		{template.config.engine} &middot;{" "}
																		{template.config.teamSize} membro{template.config.teamSize > 1 ? "s" : ""} da equipe
																	</p>
																</div>
																<div className="flex gap-2">
																	<Button
																		size="sm"
																		variant="outline"
																		onClick={() => loadTemplate(template)}
																		className="border-zinc-300 text-zinc-700 hover:bg-zinc-100"
																	>
																		Carregar
																	</Button>
																	<Button
																		size="sm"
																		variant="ghost"
																		onClick={() =>
																			setTemplates(
																				templates.filter((t) => t.id !== template.id),
																			)
																		}
																		className="text-zinc-400 hover:text-zinc-900"
																	>
																		<Trash2 className="size-4" />
																	</Button>
																</div>
															</div>
														))}
													</div>
												)}
											</CardContent>
										</Card>

										</div>
								</TabsContent>
							</Tabs>
						</div>
					)}
				</div>

				{/* Customization Dialog (setup page) */}
				<Dialog open={showCustomizationDialog} onOpenChange={setShowCustomizationDialog}>
					<DialogContent className="sm:max-w-md max-h-[90vh] border-zinc-200 bg-white overflow-hidden flex flex-col">
						<DialogHeader className="shrink-0">
							<DialogTitle className="flex items-center gap-2 text-zinc-900">
								<Palette className="size-5" />
								Personalização
							</DialogTitle>
							<DialogDescription>
								Personalize a aparência do Jamify
							</DialogDescription>
						</DialogHeader>
						<div className="overflow-y-auto flex-1 pr-1">
							{renderCustomizationContent()}
						</div>
						<DialogFooter className="shrink-0">
							<Button onClick={() => setShowCustomizationDialog(false)} className="w-full">
								Fechar
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		);
	}

	return (
		<div
			className={cn("min-h-screen p-4 md:p-8", focusMode && "!bg-zinc-950")}
			style={focusMode ? undefined : getBackgroundStyle()}
		>
			<div className="mx-auto max-w-7xl">
				{/* Header */}
				<div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
					<div className="flex items-center gap-3">
						<Button variant="ghost" size="sm" onClick={backToSetup} className="text-white/80 hover:bg-white/10 hover:text-white">
							<ArrowLeft className="mr-2 size-4" />
							Voltar
						</Button>
						<div>
							<h1 className="text-3xl font-bold text-white flex items-center gap-2">
								<img src={jamifyLogo} alt="Jamify Logo" className="size-8 rounded-lg object-contain" />
								{config.theme || "Jamify"}
								{jamFinished && <Badge variant="secondary">Finalizada</Badge>}
							</h1>
							<p className="text-zinc-400">
								{config.duration}h {config.engine} Jam
							</p>
						</div>
					</div>
					<div className="flex gap-2">
						<Button variant="outline" size="sm" onClick={() => setFocusMode(!focusMode)} className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent">
							<Target className="mr-2 size-4" />
							{focusMode ? "Sair do Foco" : "Modo Foco"}
						</Button>
						<Button variant="outline" size="sm" onClick={exportToPDF} className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent">
							<Download className="mr-2 size-4" />
							Exportar
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={endJam}
							disabled={jamFinished}
							className="border-white/20 text-white/80 hover:bg-white/10 hover:text-white bg-transparent"
						>
							<Save className="mr-2 size-4" />
							{jamFinished ? "Jam Finalizada" : "Finalizar Jam"}
						</Button>
					</div>
				</div>

				{emergencyMode && (
					<div className="mb-6 rounded-lg border-2 border-red-500 bg-red-50 p-4">
						<div className="flex items-center gap-2 text-red-600">
							<AlertTriangle className="size-5" />
							<span className="font-semibold">Modo de Emergência Ativo</span>
						</div>
						<p className="mt-1 text-sm text-red-600">
							Tarefas extras foram ocultadas. Foque apenas nas tarefas essenciais e
							importantes!
						</p>
					</div>
				)}

				<div className="grid gap-6 lg:grid-cols-3">
					{/* Main Dashboard */}
					<div className="space-y-6 lg:col-span-2">
						{/* Timer Card */}
						<Card className="border-zinc-200 bg-white">
							<CardHeader>
								<CardTitle className="flex items-center justify-between text-zinc-900">
									<span className="flex items-center gap-2">
										<Clock className="size-5" />
										Tempo Restante
									</span>
									<Button
										variant="ghost"
										size="sm"
										onClick={toggleTimer}
										disabled={jamFinished}
										className="text-zinc-700 hover:bg-zinc-100"
									>
										{timerRunning ? (
											<PauseCircle className="size-5" />
										) : (
											<PlayCircle className="size-5" />
										)}
									</Button>
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="text-center">
									<div className="mb-4 text-5xl font-bold text-zinc-900">
										{formatTime(timeRemaining)}
									</div>
									<Progress value={100 - timeProgress} className="h-3 mb-2" />
									<p className="text-sm text-zinc-400">
										{Math.round(100 - timeProgress)}% restante
									</p>
								</div>
							</CardContent>
						</Card>

						{/* AI Suggestions */}
						{!focusMode && (
							<Card className="border-zinc-200 bg-white">
								<CardHeader
									className="cursor-pointer hover:bg-zinc-50 rounded-t-lg transition-colors"
									onClick={() => setShowAiSection(!showAiSection)}
								>
									<CardTitle className="flex items-center justify-between text-zinc-900">
										<div className="flex items-center gap-2">
											<Sparkles className="size-5" />
											Sugestões de IA
										</div>
										{showAiSection ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
									</CardTitle>
								</CardHeader>
								{showAiSection && (
									<CardContent className="space-y-4">
										<div className="space-y-2">
											<Label htmlFor="ai-prompt" className="text-zinc-600">O que você precisa?</Label>
											<Textarea
												id="ai-prompt"
												placeholder="Ex: Como posso melhorar a jogabilidade do meu jogo de plataforma?"
												value={aiSuggestionPrompt}
												onChange={(e) => setAiSuggestionPrompt(e.target.value)}
												rows={3}
											/>
										</div>
										<Button onClick={getAiSuggestions} disabled={loadingAi} className="w-full">
											<Sparkles className="mr-2 size-4" />
											{loadingAi ? "Pensando..." : "Obter Sugestões"}
										</Button>
										{aiSuggestions && (
											<div className="rounded-lg border border-zinc-200 bg-white p-4">
												<pre className="whitespace-pre-wrap text-sm text-zinc-600">{aiSuggestions}</pre>
											</div>
										)}
									</CardContent>
								)}
							</Card>
						)}

						{/* Current Phase */}
						<Card className="border-zinc-200 bg-white">
							<CardHeader>
								<CardTitle className="flex items-center gap-2 text-zinc-900">
									<Calendar className="size-5" />
									Fase Atual
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="space-y-3">
									{phases.map((phase, index) => (
										<div
											key={phase.name}
											className={cn(
												"rounded-lg border p-3 transition-all",
												index === currentPhaseIndex
													? "border-yellow-500 bg-yellow-50"
													: "border-zinc-200",
											)}
										>
											<div className="flex items-center justify-between mb-2">
												<span className="font-medium text-zinc-700">{phase.name}</span>
												<Badge
													variant={
														index === currentPhaseIndex
															? "default"
															: "secondary"
													}
												>
													{phase.hours}h
												</Badge>
											</div>
											{!focusMode && (
												<div className="flex items-center gap-2">
													<Slider
														value={[phase.hours]}
														min={0.5}
														max={config.duration}
														step={0.5}
														onValueChange={(value) =>
															adjustPhaseHours(index, value[0])
														}
														className="flex-1"
													/>
												</div>
											)}
										</div>
									))}
								</div>
							</CardContent>
						</Card>

						{/* Tasks Checklist */}
						<Card className="border-zinc-200 bg-white">
							<CardHeader>
								<CardTitle className="flex items-center gap-2 text-zinc-900">
									<CheckCircle2 className="size-5" />
									Tarefas
								</CardTitle>
								<CardDescription>
									{completedTasks} de {totalTasks} concluídas
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-2 mb-4">
									{visibleTasks.map((task) => {
										const isExpanded = expandedTaskId === task.id;
										const taskStatus = task.status || (task.completed ? "done" : "todo");
										return (
										<div
											key={task.id}
											className={cn(
												"rounded-lg border transition-all duration-300",
												taskStatus === "done" && "opacity-60 bg-green-50 border-green-300",
												taskStatus === "in_progress" && "bg-blue-50 border-blue-300",
												taskStatus === "todo" && "border-zinc-200",
												completingTask === task.id && "scale-105 bg-green-500/20 border-green-500 shadow-lg shadow-green-500/50",
											)}
										>
											{/* Task header - clickable to expand */}
											<div
												className="flex items-start gap-3 p-3 cursor-pointer select-none"
												onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
											>
												<ChevronRight
													className={cn(
														"size-4 mt-1 text-zinc-400 transition-transform duration-200 shrink-0",
														isExpanded && "rotate-90",
													)}
												/>
												{/* Status indicator icon */}
												<button
													className="mt-0.5 shrink-0"
													onClick={(e) => {
														e.stopPropagation();
														const next: TaskStatus = taskStatus === "todo" ? "in_progress" : taskStatus === "in_progress" ? "done" : "todo";
														updateTaskStatus(task.id, next);
													}}
													title={taskStatus === "todo" ? "A Fazer" : taskStatus === "in_progress" ? "Em Andamento" : "Completa"}
												>
													{taskStatus === "done" ? (
														<CheckCircle2 className="size-5 text-green-500" />
													) : taskStatus === "in_progress" ? (
														<CircleDot className="size-5 text-blue-500" />
													) : (
														<Circle className="size-5 text-zinc-300" />
													)}
												</button>
												<div className="flex-1 min-w-0">
													<p
														className={cn(
															"font-medium text-zinc-700 transition-all duration-300",
															taskStatus === "done" && "line-through text-zinc-500",
														)}
													>
														{task.title}
													</p>
													<div className="flex flex-wrap gap-2 mt-1">
														<Badge
															variant={taskStatus === "done" ? "secondary" : taskStatus === "in_progress" ? "default" : "outline"}
															className={cn(
																taskStatus === "todo" && "border-zinc-300 text-zinc-500",
																taskStatus === "in_progress" && "bg-blue-100 text-blue-700 border-blue-200",
																taskStatus === "done" && "bg-green-100 text-green-700 border-green-200",
															)}
														>
															{taskStatus === "todo" ? "A Fazer" : taskStatus === "in_progress" ? "Em Andamento" : "Completa"}
														</Badge>
														<Badge variant={getPriorityColor(task.priority)}>
															{task.priority}
														</Badge>
														<Badge variant="outline" className="border-zinc-300 text-zinc-400">{task.phase}</Badge>
														{task.assignee && (
															<Badge variant="secondary">{task.assignee}</Badge>
														)}
														{task.notes && (
															<MessageSquare className="size-3.5 text-zinc-400 mt-0.5" />
														)}
													</div>
												</div>
												<Button
													variant="ghost"
													size="sm"
													onClick={(e) => {
														e.stopPropagation();
														deleteTask(task.id);
													}}
													className="text-zinc-400 hover:text-zinc-900 shrink-0"
												>
													<Trash2 className="size-4" />
												</Button>
											</div>

											{/* Expanded section */}
											{isExpanded && (
												<div className="px-3 pb-3 pt-0 border-t border-zinc-100 space-y-3">
													{/* Status selector */}
													<div className="pt-3">
														<Label className="text-xs text-zinc-500 mb-1.5 block">Status</Label>
														<div className="flex gap-1.5">
															{([
																{ value: "todo", label: "A Fazer", icon: Circle, color: "text-zinc-400 border-zinc-300 hover:bg-zinc-50" },
																{ value: "in_progress", label: "Em Andamento", icon: CircleDot, color: "text-blue-500 border-blue-300 hover:bg-blue-50" },
																{ value: "done", label: "Completa", icon: CheckCircle2, color: "text-green-500 border-green-300 hover:bg-green-50" },
															] as const).map(({ value, label, icon: Icon, color }) => (
																<Button
																	key={value}
																	variant="outline"
																	size="sm"
																	className={cn(
																		"flex-1 gap-1.5 text-xs h-8",
																		color,
																		taskStatus === value && value === "todo" && "bg-zinc-100 ring-1 ring-zinc-400",
																		taskStatus === value && value === "in_progress" && "bg-blue-100 ring-1 ring-blue-400",
																		taskStatus === value && value === "done" && "bg-green-100 ring-1 ring-green-400",
																	)}
																	onClick={(e) => {
																		e.stopPropagation();
																		updateTaskStatus(task.id, value);
																	}}
																>
																	<Icon className="size-3.5" />
																	{label}
																</Button>
															))}
														</div>
													</div>

													{/* Description */}
													<div>
														<Label className="text-xs text-zinc-500 mb-1.5 block">Descrição</Label>
														<Textarea
															value={task.description || ""}
															onChange={(e) => updateTaskDescription(task.id, e.target.value)}
															placeholder="Adicione uma descrição detalhada da tarefa..."
															className="min-h-[60px] text-sm resize-none"
															onClick={(e) => e.stopPropagation()}
														/>
													</div>

													{/* Notes */}
													<div>
														<Label className="text-xs text-zinc-500 mb-1.5 block">Notas</Label>
														<Textarea
															value={task.notes || ""}
															onChange={(e) => updateTaskNotes(task.id, e.target.value)}
															placeholder="Adicione notas, observações ou lembretes..."
															className="min-h-[60px] text-sm resize-none"
															onClick={(e) => e.stopPropagation()}
														/>
													</div>

													{/* Assignee selector in expanded view */}
													{teamMembers.length > 0 && !focusMode && (
														<div>
															<Label className="text-xs text-zinc-500 mb-1.5 block">Atribuir a</Label>
															<Select
																value={task.assignee || ""}
																onValueChange={(value) => updateTaskAssignee(task.id, value)}
															>
																<SelectTrigger className="h-8 text-xs" onClick={(e) => e.stopPropagation()}>
																	<SelectValue placeholder="Atribuir a..." />
																</SelectTrigger>
																<SelectContent>
																	<SelectItem value="none">Não atribuído</SelectItem>
																	{teamMembers.map((member) => (
																		<SelectItem key={member.id} value={member.name}>
																			{member.name}
																		</SelectItem>
																	))}
																</SelectContent>
															</Select>
														</div>
													)}

													{/* Priority and Phase info */}
													<div className="flex gap-3">
														<div className="flex-1">
															<Label className="text-xs text-zinc-500 mb-1.5 block">Prioridade</Label>
															<Select
																value={task.priority}
																onValueChange={(value) => {
																	setTasks(tasks.map(t => t.id === task.id ? { ...t, priority: value as Priority } : t));
																}}
															>
																<SelectTrigger className="h-8 text-xs" onClick={(e) => e.stopPropagation()}>
																	<SelectValue />
																</SelectTrigger>
																<SelectContent>
																	<SelectItem value="essential">Essencial</SelectItem>
																	<SelectItem value="important">Importante</SelectItem>
																	<SelectItem value="extra">Extra</SelectItem>
																</SelectContent>
															</Select>
														</div>
														<div className="flex-1">
															<Label className="text-xs text-zinc-500 mb-1.5 block">Fase</Label>
															<Select
																value={task.phase}
																onValueChange={(value) => {
																	setTasks(tasks.map(t => t.id === task.id ? { ...t, phase: value } : t));
																}}
															>
																<SelectTrigger className="h-8 text-xs" onClick={(e) => e.stopPropagation()}>
																	<SelectValue />
																</SelectTrigger>
																<SelectContent>
																	{phases.map((phase) => (
																		<SelectItem key={phase.name} value={phase.name}>
																			{phase.name}
																		</SelectItem>
																	))}
																</SelectContent>
															</Select>
														</div>
													</div>
												</div>
											)}
										</div>
									);
									})}
								</div>

								{!focusMode && (
								<div className="flex gap-2">
									<Dialog>
										<DialogTrigger asChild>
											<Button variant="outline" className="flex-1 border-zinc-300 text-zinc-700 hover:bg-zinc-100">
												<Plus className="mr-2 size-4" />
												Adicionar Tarefa
											</Button>
										</DialogTrigger>
										<DialogContent className="border-zinc-200 bg-white">
											<DialogHeader>
												<DialogTitle className="text-zinc-900">Adicionar Nova Tarefa</DialogTitle>
												<DialogDescription>
													Crie uma tarefa personalizada para sua jam
												</DialogDescription>
											</DialogHeader>
											<div className="space-y-4">
												<div className="space-y-2">
													<Label htmlFor="taskTitle" className="text-zinc-600">Título da Tarefa</Label>
													<Input
														id="taskTitle"
														value={newTaskTitle}
														onChange={(e) => setNewTaskTitle(e.target.value)}
														placeholder="ex: Adicionar animações do jogador"
													/>
												</div>
												<div className="space-y-2">
													<Label htmlFor="taskPriority" className="text-zinc-600">Prioridade</Label>
													<Select
														value={newTaskPriority}
														onValueChange={(value) =>
															setNewTaskPriority(value as Priority)
														}
													>
														<SelectTrigger id="taskPriority">
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="essential">
																Essencial
															</SelectItem>
															<SelectItem value="important">
																Importante
															</SelectItem>
															<SelectItem value="extra">Extra</SelectItem>
														</SelectContent>
													</Select>
												</div>
												<div className="space-y-2">
													<Label htmlFor="taskPhase" className="text-zinc-600">Fase</Label>
													<Select
														value={newTaskPhase}
														onValueChange={setNewTaskPhase}
													>
														<SelectTrigger id="taskPhase">
															<SelectValue placeholder="Selecione a fase" />
														</SelectTrigger>
														<SelectContent>
															{phases.map((phase) => (
																<SelectItem key={phase.name} value={phase.name}>
																	{phase.name}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
												{teamMembers.length > 0 && (
													<div className="space-y-2">
														<Label htmlFor="taskAssignee" className="text-zinc-600">Atribuir a</Label>
														<Select
															value={newTaskAssignee}
															onValueChange={setNewTaskAssignee}
														>
															<SelectTrigger id="taskAssignee">
																<SelectValue placeholder="Selecione um membro" />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="none">Não atribuído</SelectItem>
																{teamMembers.map((member) => (
																	<SelectItem key={member.id} value={member.name}>
																		{member.name}
																	</SelectItem>
																))}
															</SelectContent>
														</Select>
													</div>
												)}
											</div>
											<DialogFooter>
												<Button onClick={addTask}>Adicionar Tarefa</Button>
											</DialogFooter>
										</DialogContent>
									</Dialog>

									<Button
										variant="outline"
										className="flex-1 border-zinc-300 text-zinc-700 hover:bg-zinc-100"
										onClick={() => setShowBulkImportDialog(true)}
									>
										<ClipboardList className="mr-2 size-4" />
										Importar Lista
									</Button>
								</div>
								)}
							</CardContent>
						</Card>
					</div>

					{/* Sidebar */}
					<div className="space-y-6">
						{/* Overview Stats */}
						<Card className="border-zinc-200 bg-white">
							<CardHeader>
								<CardTitle className="text-zinc-900">Visão Geral</CardTitle>
							</CardHeader>
							<CardContent className="space-y-4">
								<div>
									<div className="flex justify-between text-sm mb-1">
										<span className="text-zinc-400">
											Progresso de Tarefas
										</span>
										<span className="font-medium text-zinc-700">
											{Math.round(completionPercentage)}%
										</span>
									</div>
									<Progress value={completionPercentage} className="h-2" />
								</div>

								<div className="space-y-2">
									<div className="flex justify-between">
										<span className="text-sm text-zinc-400">
											Total de Tarefas
										</span>
										<span className="font-medium text-zinc-700">{totalTasks}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-sm text-zinc-400">
											Concluídas
										</span>
										<span className="font-medium text-green-600">{completedTasks}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-sm text-zinc-400">
											Em Andamento
										</span>
										<span className="font-medium text-blue-600">
											{visibleTasks.filter((t) => (t.status || (t.completed ? "done" : "todo")) === "in_progress").length}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-sm text-zinc-400">
											A Fazer
										</span>
										<span className="font-medium text-zinc-700">
											{visibleTasks.filter((t) => (t.status || (t.completed ? "done" : "todo")) === "todo").length}
										</span>
									</div>
								</div>

								<div className="pt-2 border-t border-zinc-200">
									<div className="flex justify-between">
										<span className="text-sm text-zinc-400">
											Fase Atual
										</span>
										<span className="font-medium text-zinc-700">
											{phases[currentPhaseIndex]?.name || "Planejamento"}
										</span>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Team Members */}
						{!focusMode && (
							<Card className="border-zinc-200 bg-white">
								<CardHeader
									className="cursor-pointer hover:bg-zinc-50 rounded-t-lg transition-colors"
									onClick={() => setShowTeamSection(!showTeamSection)}
								>
									<CardTitle className="flex items-center justify-between text-zinc-900">
										<div className="flex items-center gap-2">
											<Users className="size-5" />
											Membros do Time
											{teamMembers.length > 0 && (
												<Badge variant="secondary">{teamMembers.length}</Badge>
											)}
										</div>
										{showTeamSection ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
									</CardTitle>
								</CardHeader>
								{showTeamSection && (
									<CardContent className="space-y-4">
										{teamMembers.length === 0 ? (
											<p className="text-sm text-zinc-500 text-center py-4">
												Nenhum membro adicionado
											</p>
										) : (
											<div className="space-y-2">
												{teamMembers.map((member) => (
													<div
														key={member.id}
														className="flex items-center justify-between rounded-lg border border-zinc-200 p-2"
													>
														<span className="text-sm text-zinc-600">{member.name}</span>
														<Button
															variant="ghost"
															size="sm"
															onClick={() => removeTeamMember(member.id)}
															className="text-zinc-400 hover:text-zinc-900"
														>
															<Trash2 className="size-3" />
														</Button>
													</div>
												))}
											</div>
										)}
										<div className="flex gap-2">
											<Input
												placeholder="Nome do membro"
												value={newMemberName}
												onChange={(e) => setNewMemberName(e.target.value)}
												onKeyDown={(e) => e.key === "Enter" && addTeamMember()}
											/>
											<Button size="sm" onClick={addTeamMember}>
												<Plus className="size-4" />
											</Button>
										</div>
									</CardContent>
								)}
							</Card>
						)}

						{/* Settings */}
						{!focusMode && (
							<Card className="border-zinc-200 bg-white">
								<CardHeader
									className="cursor-pointer hover:bg-zinc-50 rounded-t-lg transition-colors"
									onClick={() => setShowSettingsSection(!showSettingsSection)}
								>
									<CardTitle className="flex items-center justify-between text-zinc-900">
										<div className="flex items-center gap-2">
											<Settings className="size-5" />
											Configurações
										</div>
										{showSettingsSection ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
									</CardTitle>
								</CardHeader>
								{showSettingsSection && (
									<CardContent className="space-y-4">
										<div className="space-y-2">
											<Label className="text-zinc-600">Limite do Modo de Emergência</Label>
											<div className="flex items-center gap-2">
												<Slider
													value={[emergencyThreshold]}
													min={10}
													max={50}
													step={5}
													onValueChange={(value) =>
														setEmergencyThreshold(value[0])
													}
													className="flex-1"
												/>
												<span className="text-sm font-medium w-12 text-right text-zinc-600">
													{emergencyThreshold}%
												</span>
											</div>
											<p className="text-xs text-zinc-500">
												Ocultar tarefas extras quando o tempo restante cair abaixo
												deste limite
											</p>
										</div>

										<div className="flex items-center justify-between">
											<div className="space-y-0.5">
												<Label className="text-zinc-600">Tamanho da Equipe</Label>
												<p className="text-sm text-zinc-500">
													{config.teamSize} membro{config.teamSize > 1 ? "s" : ""}
												</p>
											</div>
											<Users className="size-5 text-zinc-500" />
										</div>

										<div className="pt-2 border-t border-zinc-200">
											<Button
												variant="outline"
												size="sm"
												className="w-full border-zinc-300 text-zinc-700 hover:bg-zinc-100"
												onClick={() => setShowCustomizationDialog(true)}
											>
												<Palette className="mr-2 size-4" />
												Personalizar Aparencia
											</Button>
										</div>
									</CardContent>
								)}
							</Card>
						)}

						{/* Integrations */}
						{!focusMode && (
							<Card className="border-zinc-200 bg-white">
								<CardHeader
									className="cursor-pointer hover:bg-zinc-50 rounded-t-lg transition-colors"
									onClick={() => setShowIntegrationsSection(!showIntegrationsSection)}
								>
									<CardTitle className="flex items-center justify-between text-zinc-900">
										<div className="flex items-center gap-2">
											<ArrowRightLeft className="size-5" />
											Integrações
											{(notionConnected || gcalConnected) && (
												<Badge variant="secondary" className="text-xs">
													{[notionConnected && "Notion", gcalConnected && "GCal"].filter(Boolean).join(" + ")}
												</Badge>
											)}
										</div>
										{showIntegrationsSection ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
									</CardTitle>
								</CardHeader>
								{showIntegrationsSection && (
									<CardContent className="space-y-3">
										{/* Notion Status */}
										<div className="rounded-lg border border-zinc-200 p-3 space-y-2">
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-2">
													<FileText className="size-4 text-zinc-400" />
													<span className="text-sm font-medium text-zinc-700">Notion</span>
												</div>
												<Badge variant={notionConnected ? "default" : "secondary"} className="text-xs">
													{notionConnected ? "Conectado" : "Desconectado"}
												</Badge>
											</div>
											{notionConnected && notionDbName && (
												<p className="text-xs text-zinc-500 truncate">{notionDbName}</p>
											)}
											{notionConnected && (
												<div className="flex flex-wrap gap-1.5">
													<Button size="sm" variant="outline" className="h-7 text-xs border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleExportTasksToNotion} disabled={integrationLoading}>
														<Upload className="mr-1 size-3" />Exportar Tarefas
													</Button>
													<Button size="sm" variant="outline" className="h-7 text-xs border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleImportFromNotion} disabled={integrationLoading}>
														<Download className="mr-1 size-3" />Importar
													</Button>
												</div>
											)}
										</div>

										{/* Google Calendar Status */}
										<div className="rounded-lg border border-zinc-200 p-3 space-y-2">
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-2">
													<Calendar className="size-4 text-zinc-400" />
													<span className="text-sm font-medium text-zinc-700">Google Calendar</span>
												</div>
												<Badge variant={gcalConnected ? "default" : "secondary"} className="text-xs">
													{gcalConnected ? "Conectado" : "Desconectado"}
												</Badge>
											</div>
											{gcalConnected && (
												<div className="flex flex-wrap gap-1.5">
													<Button size="sm" variant="outline" className="h-7 text-xs border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleExportPhasesToGCal} disabled={integrationLoading}>
														<CalendarPlus className="mr-1 size-3" />Exportar Fases
													</Button>
													<Button size="sm" variant="outline" className="h-7 text-xs border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleImportFromGCal} disabled={integrationLoading}>
														<Download className="mr-1 size-3" />Importar
													</Button>
												</div>
											)}
										</div>

										{/* Imported Items Preview */}
										{importedNotionTasks.length > 0 && (
											<div className="rounded-lg border border-blue-300 bg-blue-50 p-3 space-y-2">
												<div className="flex items-center justify-between">
													<span className="text-xs font-medium text-blue-700">
														{importedNotionTasks.length} tarefas do Notion
													</span>
													<Button size="sm" variant="default" className="h-6 text-xs" onClick={addImportedNotionTasksToJam}>
														<Plus className="mr-1 size-3" />Adicionar a Jam
													</Button>
												</div>
												<div className="max-h-24 overflow-y-auto space-y-1">
													{importedNotionTasks.slice(0, 5).map((t, i) => (
														<p key={i} className="text-xs text-zinc-400 truncate">
															{t.completed ? "+" : "-"} {t.title}
														</p>
													))}
													{importedNotionTasks.length > 5 && (
														<p className="text-xs text-zinc-500">+{importedNotionTasks.length - 5} mais...</p>
													)}
												</div>
											</div>
										)}

										{importedGcalEvents.length > 0 && (
											<div className="rounded-lg border border-green-300 bg-green-50 p-3 space-y-2">
												<div className="flex items-center justify-between">
													<span className="text-xs font-medium text-green-700">
														{importedGcalEvents.length} eventos do Calendar
													</span>
													<Button size="sm" variant="default" className="h-6 text-xs" onClick={addGcalEventsAsPhases}>
														<Plus className="mr-1 size-3" />Adicionar como Fases
													</Button>
												</div>
												<div className="max-h-24 overflow-y-auto space-y-1">
													{importedGcalEvents.slice(0, 5).map((e, i) => (
														<p key={i} className="text-xs text-zinc-400 truncate">
															{e.title} - {new Date(e.start).toLocaleDateString("pt-BR")}
														</p>
													))}
													{importedGcalEvents.length > 5 && (
														<p className="text-xs text-zinc-500">+{importedGcalEvents.length - 5} mais...</p>
													)}
												</div>
											</div>
										)}

										<Button
											variant="outline"
											size="sm"
											className="w-full border-zinc-300 text-zinc-700 hover:bg-zinc-100"
											onClick={() => setShowIntegrationsDialog(true)}
										>
											<Settings className="mr-2 size-4" />
											Configurar Integrações
										</Button>
									</CardContent>
								)}
							</Card>
						)}

						{/* Priority Legend */}
						<Card className="border-zinc-200 bg-white">
							<CardHeader>
								<CardTitle className="text-zinc-900">Níveis de Prioridade</CardTitle>
							</CardHeader>
							<CardContent className="space-y-2">
								<div className="flex items-center gap-2">
									<Badge variant="destructive">Essencial</Badge>
									<span className="text-sm text-zinc-400">
										Deve completar
									</span>
								</div>
								<div className="flex items-center gap-2">
									<Badge variant="default">Importante</Badge>
									<span className="text-sm text-zinc-400">
										Deveria completar
									</span>
								</div>
								<div className="flex items-center gap-2">
									<Badge variant="secondary">Extra</Badge>
									<span className="text-sm text-zinc-400">
										Seria bom ter
									</span>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Customization Dialog - Planning page */}
				<Dialog open={showCustomizationDialog} onOpenChange={setShowCustomizationDialog}>
					<DialogContent className="sm:max-w-md max-h-[90vh] border-zinc-200 bg-white overflow-hidden flex flex-col">
						<DialogHeader className="shrink-0">
							<DialogTitle className="flex items-center gap-2 text-zinc-900">
								<Palette className="size-5" />
								Personalização
							</DialogTitle>
							<DialogDescription>
								Personalize a aparência do Jamify
							</DialogDescription>
						</DialogHeader>
						<div className="overflow-y-auto flex-1 pr-1">
							{renderCustomizationContent()}
						</div>
						<DialogFooter className="shrink-0">
							<Button onClick={() => setShowCustomizationDialog(false)} className="w-full">
								Fechar
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>

				{/* Active Jams Dialog */}
				<Dialog open={showJamsDialog} onOpenChange={setShowJamsDialog}>
					<DialogContent className="max-w-2xl border-zinc-200 bg-white">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2 text-zinc-900">
								<History className="size-5" />
								Minhas Jams Ativas ({activeJams.length})
							</DialogTitle>
							<DialogDescription>
								Selecione uma jam para continuar trabalhando
							</DialogDescription>
						</DialogHeader>
						<div className="space-y-2 max-h-96 overflow-y-auto">
							{activeJams.map((jam) => {
								const jamConfig = JSON.parse(jam.config || "{}");
								const jamTasks = JSON.parse(jam.tasks || "[]");
								const completedTasksCount = jamTasks.filter((t: Task) => t.completed).length;
								const totalTasksCount = jamTasks.length;
								const completionRate = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

								return (
									<div
										key={jam.id}
										className="rounded-lg border border-zinc-200 p-4 hover:bg-zinc-50 cursor-pointer transition-colors"
										onClick={() => {
											loadJamFromDatabase(jam);
											setShowJamsDialog(false);
										}}
									>
										<div className="flex items-start justify-between mb-2">
											<div>
												<h3 className="font-semibold text-zinc-900">{jam.name}</h3>
												<p className="text-sm text-zinc-400">
													{jamConfig.duration}h - {jamConfig.engine}
												</p>
											</div>
											<Badge variant="secondary">
												{completionRate}% concluído
											</Badge>
										</div>
										<div className="text-sm text-zinc-400">
											{completedTasksCount} de {totalTasksCount} tarefas concluídas
										</div>
										<div className="text-xs text-zinc-500 mt-1">
											Iniciada em: {new Date(parseInt(jam.started_at || "0")).toLocaleString('pt-BR')}
										</div>
									</div>
								);
							})}
						</div>
						<DialogFooter>
							<Button onClick={() => setShowJamsDialog(false)}>
								Fechar
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>

				{/* Integrations Dialog */}
				<Dialog open={showIntegrationsDialog} onOpenChange={setShowIntegrationsDialog}>
					<DialogContent className="sm:max-w-xl border-zinc-200 bg-white">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2 text-zinc-900">
								<ArrowRightLeft className="size-5" />
								Integrações
							</DialogTitle>
							<DialogDescription>
								Conecte o Notion e Google Calendar para sincronizar datas e listas
							</DialogDescription>
						</DialogHeader>

						<Tabs value={integrationsTab} onValueChange={(v) => setIntegrationsTab(v as "notion" | "gcal")}>
							<TabsList className="grid w-full grid-cols-2 bg-zinc-100">
								<TabsTrigger value="notion" className="flex items-center gap-2">
									<FileText className="size-4" />
									Notion
								</TabsTrigger>
								<TabsTrigger value="gcal" className="flex items-center gap-2">
									<Calendar className="size-4" />
									Google Calendar
								</TabsTrigger>
							</TabsList>

							{/* Notion Tab */}
							<TabsContent value="notion" className="space-y-4 mt-4">
								<div className="space-y-3">
									<div className="flex items-center justify-between">
										<Label className="text-sm font-medium text-zinc-700">Conexão</Label>
										{notionConnected ? (
											<Badge className="bg-green-600 text-white">Conectado</Badge>
										) : notionKeyConfirmed ? (
											<Badge variant="outline" className="border-yellow-500 text-yellow-700">Etapa 2/2</Badge>
										) : (
											<Badge variant="secondary">Etapa 1/2</Badge>
										)}
									</div>

									{!notionConnected ? (
										<div className="space-y-4">
											{/* Step 1: Integration Key */}
											<div className={cn(
												"rounded-lg border p-3 space-y-2 transition-all",
												notionKeyConfirmed
													? "border-green-300 bg-green-50"
													: "border-zinc-200"
											)}>
												<div className="flex items-center justify-between">
													<Label className="text-sm font-medium flex items-center gap-2 text-zinc-700">
														<KeyRound className="size-4" />
														Etapa 1: Chave de Integração
													</Label>
													{notionKeyConfirmed && (
														<Badge className="bg-green-600 text-white text-xs h-5">
															<Check className="size-3 mr-1" />
															Confirmada
														</Badge>
													)}
												</div>

												{!notionKeyConfirmed ? (
													<>
														<Label htmlFor="notion-key" className="text-xs text-zinc-500">
															Token de integração interna do Notion (Internal Integration Token)
														</Label>
														<div className="flex gap-2">
															<Input
																id="notion-key"
																type="password"
																placeholder="ntn_... ou secret_..."
																value={notionIntegrationKey}
																onChange={(e) => setNotionIntegrationKey(e.target.value)}
																onKeyDown={(e) => {
																	if (e.key === "Enter" && notionIntegrationKey.trim()) {
																		setNotionKeyConfirmed(true);
																		saveNotionConfig({ databaseId: notionDbId || "", integrationKey: notionIntegrationKey });
																		toast.success("Chave de integração salva! Agora insira o UUID do database.");
																	}
																}}
																className="flex-1 font-mono text-xs"
															/>
															<Button
																onClick={() => {
																	if (!notionIntegrationKey.trim()) {
																		toast.error("Insira a chave de integração do Notion");
																		return;
																	}
																	setNotionKeyConfirmed(true);
																	saveNotionConfig({ databaseId: notionDbId || "", integrationKey: notionIntegrationKey });
																	toast.success("Chave de integração salva! Agora insira o UUID do database.");
																}}
																size="sm"
															>
																<Check className="size-4" />
															</Button>
														</div>
														<div className="rounded-md border border-blue-300 bg-blue-50 p-2.5 text-xs text-blue-700 space-y-1">
															<p className="font-medium text-blue-700">Como obter a chave:</p>
															<ol className="list-decimal list-inside space-y-0.5 pl-1">
																<li>Acesse <span className="font-medium text-blue-600">notion.so/profile/integrations</span></li>
																<li>Clique em <span className="font-medium text-blue-600">"Nova integração"</span> (ou selecione uma existente)</li>
																<li>Dê um nome (ex: "Jamify") e selecione o workspace</li>
																<li>Copie o <span className="font-medium text-blue-600">"Internal Integration Secret"</span> (começa com <code className="bg-blue-900/50 px-1 rounded">ntn_</code> ou <code className="bg-blue-900/50 px-1 rounded">secret_</code>)</li>
																<li>Cole aqui acima e clique no botão de confirmar</li>
															</ol>
														</div>
													</>
												) : (
													<div className="flex items-center justify-between">
														<p className="text-xs text-zinc-500 font-mono">
															{notionIntegrationKey.slice(0, 8)}{"*".repeat(12)}{notionIntegrationKey.slice(-4)}
														</p>
														<Button
															variant="ghost"
															size="sm"
															onClick={() => {
																setNotionKeyConfirmed(false);
															}}
															className="text-zinc-400 hover:text-zinc-600 h-6 text-xs"
														>
															Alterar
														</Button>
													</div>
												)}
											</div>

											{/* Step 2: Database UUID */}
											<div className={cn(
												"rounded-lg border p-3 space-y-2 transition-all",
												!notionKeyConfirmed
													? "border-white/5 opacity-50 pointer-events-none"
													: "border-zinc-200"
											)}>
												<Label className="text-sm font-medium flex items-center gap-2 text-zinc-700">
													<FileText className="size-4" />
													Etapa 2: UUID do Banco de Dados
												</Label>
												<Label htmlFor="notion-db-id" className="text-xs text-zinc-500">
													Link ou ID do Banco de Dados do Notion
												</Label>
												<div className="flex gap-2">
													<Input
														id="notion-db-id"
														placeholder="Cole o link do Notion ou o UUID do database"
														value={notionDbId}
														onChange={(e) => setNotionDbId(e.target.value)}
														onKeyDown={(e) => e.key === "Enter" && connectNotion()}
														className="flex-1"
														disabled={!notionKeyConfirmed}
													/>
													<Button onClick={connectNotion} disabled={integrationLoading || !notionKeyConfirmed} size="sm">
														{integrationLoading ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />}
													</Button>
												</div>
												<p className="text-xs text-zinc-500">
													Cole o link completo (ex: https://notion.so/workspace/abc123...) ou apenas o UUID do database
												</p>
												<div className="rounded-md border border-yellow-500/30 bg-yellow-50 p-2.5 text-xs text-yellow-200/80 space-y-1">
													<p className="font-medium text-yellow-700">Importante - conecte o database a integração:</p>
													<ol className="list-decimal list-inside space-y-0.5 pl-1">
														<li>Abra o database no Notion</li>
														<li>Clique em <span className="font-medium text-yellow-200">...</span> (menu) no canto superior direito</li>
														<li>Vá em <span className="font-medium text-yellow-200">"Conexões"</span> (ou "Connections")</li>
														<li>Busque e adicione a integração que você criou na Etapa 1</li>
														<li>Confirme clicando em <span className="font-medium text-yellow-200">"Confirmar"</span></li>
													</ol>
													<p className="mt-1 text-yellow-700/70 italic">
														Sem essa conexão, o Jamify não terá permissão para acessar o database.
													</p>
												</div>
											</div>
										</div>
									) : (
										<div className="space-y-2">
											<div className="rounded-lg border bg-green-50 border-green-300 p-3">
												<div className="flex items-center justify-between">
													<div className="min-w-0 flex-1">
														<p className="text-sm font-medium text-green-700">{notionDbName}</p>
														<p className="text-xs text-zinc-500 truncate font-mono">{notionDbId}</p>
													</div>
													<Button variant="ghost" size="sm" onClick={disconnectNotion} className="text-red-600 hover:text-red-600 shrink-0">
														<X className="size-4" />
													</Button>
												</div>
											</div>
											{notionIntegrationKey && (
												<div className="flex items-center gap-2 text-xs text-zinc-500">
													<KeyRound className="size-3" />
													<span>Chave:</span>
													<span className="font-mono">
														{notionIntegrationKey.slice(0, 8)}{"*".repeat(8)}{notionIntegrationKey.slice(-4)}
													</span>
												</div>
											)}
										</div>
									)}
								</div>

								{/* Export/Import Actions */}
								{notionConnected && (
									<div className="space-y-3">
										<div className="border-t border-zinc-200 pt-3">
											<Label className="text-sm font-medium mb-2 block text-zinc-700">Exportar para o Notion</Label>
											<div className="grid grid-cols-2 gap-2">
												<Button variant="outline" size="sm" onClick={handleExportTasksToNotion} disabled={integrationLoading} className="border-zinc-300 text-zinc-700 hover:bg-zinc-100">
													{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}
													Tarefas ({tasks.length})
												</Button>
												<Button variant="outline" size="sm" onClick={handleExportPhasesToNotion} disabled={integrationLoading} className="border-zinc-300 text-zinc-700 hover:bg-zinc-100">
													{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}
													Fases ({phases.length})
												</Button>
											</div>
										</div>

										<div className="border-t border-zinc-200 pt-3">
											<Label className="text-sm font-medium mb-2 block text-zinc-700">Importar do Notion</Label>
											<Button variant="outline" size="sm" className="w-full border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleImportFromNotion} disabled={integrationLoading}>
												{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />}
												Importar Tarefas e Datas
											</Button>

											{importedNotionTasks.length > 0 && (
												<div className="mt-3 rounded-lg border border-blue-300 bg-blue-50 p-3 space-y-2">
													<div className="flex items-center justify-between">
														<span className="text-sm font-medium text-blue-700">
															<ListChecks className="inline mr-1 size-4" />
															{importedNotionTasks.length} tarefas encontradas
														</span>
														<Button size="sm" onClick={addImportedNotionTasksToJam} className="h-7 text-xs">
															<Plus className="mr-1 size-3" />Adicionar
														</Button>
													</div>
													<div className="max-h-32 overflow-y-auto space-y-1">
														{importedNotionTasks.map((t, i) => (
															<div key={i} className="flex items-center gap-2 text-xs text-zinc-400">
																<span>{t.completed ? "+" : "-"}</span>
																<span className="truncate">{t.title}</span>
																<Badge variant="outline" className="text-[10px] h-4 shrink-0 border-zinc-300">{t.priority}</Badge>
															</div>
														))}
													</div>
												</div>
											)}

											{importedNotionDates.length > 0 && (
												<div className="mt-3 rounded-lg border border-purple-500/30 bg-purple-950/20 p-3 space-y-2">
													<span className="text-sm font-medium text-purple-300">
														{importedNotionDates.length} datas encontradas
													</span>
													<div className="max-h-32 overflow-y-auto space-y-1">
														{importedNotionDates.map((d, i) => (
															<div key={i} className="text-xs text-zinc-400">
																<span className="font-medium">{d.title}</span>
																<span className="text-zinc-500 ml-2">
																	{new Date(d.start).toLocaleDateString("pt-BR")}
																	{d.end && ` - ${new Date(d.end).toLocaleDateString("pt-BR")}`}
																</span>
															</div>
														))}
													</div>
												</div>
											)}
										</div>
									</div>
								)}
							</TabsContent>

							{/* Google Calendar Tab */}
							<TabsContent value="gcal" className="space-y-4 mt-4">
								<div className="space-y-3">
									<div className="flex items-center justify-between">
										<Label className="text-sm font-medium text-zinc-700">Conexão</Label>
										{gcalConnected ? (
											<Badge className="bg-green-600 text-white">Conectado</Badge>
										) : (
											<Badge variant="secondary">Desconectado</Badge>
										)}
									</div>

									{!gcalConnected ? (
										<div className="space-y-2">
											<Button onClick={connectGoogleCalendar} disabled={integrationLoading} className="w-full">
												{integrationLoading ? (
													<><Loader2 className="mr-2 size-4 animate-spin" />Conectando...</>
												) : (
													<><Calendar className="mr-2 size-4" />Conectar Google Calendar</>
												)}
											</Button>
											<p className="text-xs text-zinc-500 text-center">
												Acesse seus calendários para importar e exportar eventos
											</p>
										</div>
									) : (
										<div className="rounded-lg border bg-green-50 border-green-300 p-3">
											<div className="flex items-center justify-between mb-2">
												<p className="text-sm font-medium text-zinc-700">Google Calendar</p>
												<Button variant="ghost" size="sm" onClick={disconnectGoogleCalendar} className="text-red-600 hover:text-red-600">
													<X className="size-4" />
												</Button>
											</div>
											{gcalCalendars.length > 0 && (
												<div className="space-y-1">
													<Label htmlFor="gcal-select" className="text-xs text-zinc-500">Calendario</Label>
													<Select value={gcalCalendarId} onValueChange={(v) => {
														setGcalCalendarId(v);
														saveCalendarConfig({ calendarId: v });
													}}>
														<SelectTrigger id="gcal-select" className="h-8 text-xs">
															<SelectValue placeholder="Selecione o calendário" />
														</SelectTrigger>
														<SelectContent>
															{gcalCalendars.map((cal) => (
																<SelectItem key={cal.id} value={cal.id}>
																	{cal.name}{cal.primary ? " (Principal)" : ""}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
											)}
										</div>
									)}
								</div>

								{/* Export/Import Actions */}
								{gcalConnected && (
									<div className="space-y-3">
										<div className="border-t border-zinc-200 pt-3">
											<Label className="text-sm font-medium mb-2 block text-zinc-700">Exportar para o Calendar</Label>
											<div className="grid grid-cols-2 gap-2">
												<Button variant="outline" size="sm" onClick={handleExportPhasesToGCal} disabled={integrationLoading} className="border-zinc-300 text-zinc-700 hover:bg-zinc-100">
													{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <CalendarPlus className="mr-2 size-4" />}
													Fases ({phases.length})
												</Button>
												<Button variant="outline" size="sm" onClick={handleExportTasksToGCal} disabled={integrationLoading} className="border-zinc-300 text-zinc-700 hover:bg-zinc-100">
													{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <CalendarPlus className="mr-2 size-4" />}
													Tarefas ({tasks.filter(t => !t.completed).length})
												</Button>
											</div>
										</div>

										<div className="border-t border-zinc-200 pt-3">
											<Label className="text-sm font-medium mb-2 block text-zinc-700">Importar do Calendar</Label>
											<Button variant="outline" size="sm" className="w-full border-zinc-300 text-zinc-700 hover:bg-zinc-100" onClick={handleImportFromGCal} disabled={integrationLoading}>
												{integrationLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />}
												Importar Eventos (próximos 30 dias)
											</Button>

											{importedGcalEvents.length > 0 && (
												<div className="mt-3 rounded-lg border border-green-300 bg-green-50 p-3 space-y-2">
													<div className="flex items-center justify-between">
														<span className="text-sm font-medium text-green-700">
															{importedGcalEvents.length} eventos encontrados
														</span>
														<Button size="sm" onClick={addGcalEventsAsPhases} className="h-7 text-xs">
															<Plus className="mr-1 size-3" />Adicionar como Fases
														</Button>
													</div>
													<div className="max-h-40 overflow-y-auto space-y-1.5">
														{importedGcalEvents.map((e, i) => (
															<div key={i} className="rounded border border-zinc-200 p-2 text-xs">
																<p className="font-medium text-zinc-600">{e.title}</p>
																<p className="text-zinc-500">
																	{new Date(e.start).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
																	{e.end && ` - ${new Date(e.end).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`}
																</p>
																{e.description && (
																	<p className="text-zinc-600 truncate mt-0.5">{e.description}</p>
																)}
															</div>
														))}
													</div>
												</div>
											)}
										</div>
									</div>
								)}
							</TabsContent>
						</Tabs>

						<DialogFooter>
							<Button onClick={() => setShowIntegrationsDialog(false)}>
								Fechar
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>

				{/* Bulk Import Dialog */}
				<Dialog open={showBulkImportDialog} onOpenChange={(open) => {
					if (!open) handleBulkImportCancel();
					else setShowBulkImportDialog(true);
				}}>
					<DialogContent className="sm:max-w-2xl max-h-[90vh] border-zinc-200 bg-white overflow-hidden flex flex-col">
						<DialogHeader className="shrink-0">
							<DialogTitle className="flex items-center gap-2 text-zinc-900">
								<ClipboardList className="size-5" />
								Importar Lista de Atividades
							</DialogTitle>
							<DialogDescription>
								Cole sua lista de atividades e o Jamify vai identificar cada uma, determinar prioridade, tempo estimado e fase automaticamente
							</DialogDescription>
						</DialogHeader>

						{bulkImportStep === "input" ? (
							<div className="space-y-4 overflow-y-auto flex-1 pr-1">
								<div className="space-y-2">
									<Label htmlFor="bulk-input" className="text-zinc-600">Lista de Atividades</Label>
									<Textarea
										id="bulk-input"
										placeholder={"Cole sua lista aqui, uma atividade por linha. Exemplos:\n\n- Implementar sistema de movimentação do jogador\n- Criar tela de menu principal\n- Adicionar música de fundo\n- Polir efeitos de partículas\n- Testar build final\n- Corrigir bug de colisão\n- Adicionar efeitos sonoros\n- Criar level tutorial\n- Implementar sistema de save/load\n- Fazer screenshot para a página do jogo"}
										value={bulkImportText}
										onChange={(e) => setBulkImportText(e.target.value)}
										rows={12}
										className="font-mono text-sm resize-none"
									/>
									<p className="text-xs text-zinc-500">
										Aceita formatos: lista com hífens (-), asteriscos (*), números (1.), ou texto simples por linha
									</p>
								</div>

								<div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 space-y-2">
									<div className="flex items-center gap-2 text-sm font-medium text-zinc-700">
										<Wand2 className="size-4" />
										O que o analisador faz:
									</div>
									<ul className="text-xs text-zinc-500 space-y-1.5 ml-6 list-disc">
										<li>Identifica cada atividade automaticamente</li>
										<li>Determina a <span className="font-medium text-zinc-700">prioridade</span> (Essencial, Importante ou Extra)</li>
										<li>Estima o <span className="font-medium text-zinc-700">tempo necessário</span> para cada tarefa</li>
										<li>Atribui a <span className="font-medium text-zinc-700">fase correta</span> do desenvolvimento</li>
										<li>Permite revisar e ajustar antes de adicionar</li>
									</ul>
								</div>
							</div>
						) : (
							<div className="space-y-4 overflow-y-auto flex-1 pr-1">
								{/* Summary stats */}
								<div className="grid grid-cols-3 gap-2">
									<div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-center">
										<p className="text-lg font-bold text-red-700">
											{parsedActivities.filter((a) => a.priority === "essential").length}
										</p>
										<p className="text-xs text-red-600">Essenciais</p>
									</div>
									<div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-center">
										<p className="text-lg font-bold text-zinc-700">
											{parsedActivities.filter((a) => a.priority === "important").length}
										</p>
										<p className="text-xs text-zinc-600">Importantes</p>
									</div>
									<div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-center">
										<p className="text-lg font-bold text-zinc-500">
											{parsedActivities.filter((a) => a.priority === "extra").length}
										</p>
										<p className="text-xs text-zinc-400">Extras</p>
									</div>
								</div>

								{/* Total time estimate */}
								<div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-3">
									<div className="flex items-center gap-2 text-sm text-zinc-700">
										<Timer className="size-4" />
										<span className="font-medium">Tempo total estimado:</span>
									</div>
									<span className="text-sm font-bold text-zinc-900">
										{(() => {
											const totalMin = parsedActivities.reduce((sum, a) => sum + a.estimatedMinutes, 0);
											const hours = Math.floor(totalMin / 60);
											const mins = totalMin % 60;
											return hours > 0 ? `${hours}h${mins > 0 ? ` ${mins}min` : ""}` : `${mins}min`;
										})()}
									</span>
								</div>

								{/* Activity list */}
								<div className="space-y-2">
									<Label className="text-zinc-600 text-sm">
										{parsedActivities.length} atividades identificadas — revise e ajuste se necessário:
									</Label>
									{parsedActivities.map((activity, index) => (
										<div
											key={index}
											className="rounded-lg border border-zinc-200 p-3 space-y-2 hover:bg-zinc-50 transition-colors"
										>
											<div className="flex items-start justify-between gap-2">
												<div className="flex-1 min-w-0">
													<p className="font-medium text-zinc-800 text-sm">{activity.title}</p>
													<div className="flex flex-wrap items-center gap-1.5 mt-1.5">
														<Badge variant={getPriorityColor(activity.priority)} className="text-[10px]">
															{activity.priority === "essential" ? "Essencial" : activity.priority === "important" ? "Importante" : "Extra"}
														</Badge>
														<Badge variant="outline" className="border-zinc-300 text-zinc-500 text-[10px]">
															<Timer className="mr-0.5 size-2.5" />
															{activity.estimatedMinutes >= 60
																? `${Math.floor(activity.estimatedMinutes / 60)}h${activity.estimatedMinutes % 60 > 0 ? `${activity.estimatedMinutes % 60}m` : ""}`
																: `${activity.estimatedMinutes}min`}
														</Badge>
														<Badge variant="outline" className="border-zinc-300 text-zinc-500 text-[10px]">
															{activity.phase}
														</Badge>
													</div>
												</div>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => removeParsedActivity(index)}
													className="text-zinc-400 hover:text-red-600 shrink-0 size-7 p-0"
												>
													<X className="size-3.5" />
												</Button>
											</div>

											{/* Inline edit controls */}
											<div className="flex gap-2">
												<Select
													value={activity.priority}
													onValueChange={(value) => updateParsedActivityPriority(index, value as Priority)}
												>
													<SelectTrigger className="h-7 text-xs flex-1">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="essential">Essencial</SelectItem>
														<SelectItem value="important">Importante</SelectItem>
														<SelectItem value="extra">Extra</SelectItem>
													</SelectContent>
												</Select>
												<Select
													value={activity.phase}
													onValueChange={(value) => updateParsedActivityPhase(index, value)}
												>
													<SelectTrigger className="h-7 text-xs flex-1">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														{phases.map((phase) => (
															<SelectItem key={phase.name} value={phase.name}>
																{phase.name}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</div>
										</div>
									))}
								</div>
							</div>
						)}

						<DialogFooter className="shrink-0 flex gap-2">
							{bulkImportStep === "input" ? (
								<>
									<Button variant="outline" onClick={handleBulkImportCancel} className="border-zinc-300 text-zinc-700">
										Cancelar
									</Button>
									<Button
										onClick={handleBulkAnalyze}
										disabled={!bulkImportText.trim()}
									>
										<Wand2 className="mr-2 size-4" />
										Analisar Atividades
									</Button>
								</>
							) : (
								<>
									<Button
										variant="outline"
										onClick={() => setBulkImportStep("input")}
										className="border-zinc-300 text-zinc-700"
									>
										<ArrowLeft className="mr-2 size-4" />
										Voltar
									</Button>
									<Button
										onClick={handleBulkImportConfirm}
										disabled={parsedActivities.length === 0}
									>
										<CheckCircle2 className="mr-2 size-4" />
										Adicionar {parsedActivities.length} Tarefas
									</Button>
								</>
							)}
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</div>
	);
}
