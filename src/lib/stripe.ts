import { loadStripe, type Stripe } from "@stripe/stripe-js";

// Stripe publishable key - configured via environment variable or defaults to test mode
const STRIPE_PUBLISHABLE_KEY =
	(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string) ||
	"pk_test_placeholder";

let stripePromise: Promise<Stripe | null> | null = null;

/**
 * Get the Stripe instance (singleton, lazy loaded)
 */
export function getStripe(): Promise<Stripe | null> {
	if (!stripePromise) {
		stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);
	}
	return stripePromise;
}

// Payment configuration for the Jamify Pro plan
export const JAMIFY_PRO_PLAN = {
	name: "Jamify Pro",
	description: "Plano anual - Jams ilimitadas, personalização completa, sem anúncios",
	priceInCents: 1500, // R$15.00
	currency: "brl",
	interval: "year" as const,
};

/**
 * Payment status types
 */
export type PaymentStatus =
	| "idle"
	| "processing"
	| "success"
	| "cancelled"
	| "error";

/**
 * Payment session result
 */
export interface PaymentResult {
	status: PaymentStatus;
	sessionId?: string;
	error?: string;
}

/**
 * Build the Stripe Payment Link URL for Pro plan checkout.
 *
 * Uses a preconfigured Stripe Payment Link from the Dashboard.
 * When VITE_STRIPE_PAYMENT_LINK is set, the user is redirected
 * to Stripe's hosted checkout page with prefilled parameters.
 *
 * For full Checkout Session flow, a backend endpoint would create
 * the session and return the URL. The env var VITE_STRIPE_CHECKOUT_API
 * can point to that endpoint.
 */
export async function createCheckoutSession(params: {
	userId: string;
	userEmail: string;
	successUrl?: string;
	cancelUrl?: string;
}): Promise<PaymentResult> {
	const currentUrl = window.location.origin + window.location.pathname;
	const successUrl =
		params.successUrl ||
		`${currentUrl}?payment=success&session_id={CHECKOUT_SESSION_ID}`;
	const cancelUrl = params.cancelUrl || `${currentUrl}?payment=cancelled`;

	try {
		// Option 1: Backend-created Checkout Session (production recommended)
		const checkoutApi = import.meta.env.VITE_STRIPE_CHECKOUT_API as string;
		if (checkoutApi) {
			const response = await fetch(checkoutApi, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					userId: params.userId,
					email: params.userEmail,
					successUrl,
					cancelUrl,
				}),
			});

			if (!response.ok) {
				return {
					status: "error",
					error: "Erro ao criar sessão de pagamento no servidor.",
				};
			}

			const data = (await response.json()) as { url?: string; sessionId?: string };
			if (data.url) {
				window.location.href = data.url;
				return { status: "processing", sessionId: data.sessionId };
			}

			return { status: "error", error: "URL de checkout não retornada pelo servidor." };
		}

		// Option 2: Preconfigured Stripe Payment Link (no backend needed)
		const paymentLink = import.meta.env.VITE_STRIPE_PAYMENT_LINK as string;
		if (paymentLink) {
			const url = new URL(paymentLink);
			url.searchParams.set("prefilled_email", params.userEmail);
			url.searchParams.set("client_reference_id", params.userId);
			window.location.href = url.toString();
			return { status: "processing" };
		}

		// Option 3: Simulated payment flow for development/demo
		return await handleDemoPayment(params);
	} catch (err) {
		const message = err instanceof Error ? err.message : "Erro desconhecido";
		return { status: "error", error: message };
	}
}

/**
 * Demo payment flow used when no Stripe keys are configured.
 * Simulates a payment process with a confirmation step.
 * Stores a payment record locally for activation.
 */
async function handleDemoPayment(params: {
	userId: string;
	userEmail: string;
}): Promise<PaymentResult> {
	const paymentSession = {
		id: `ps_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
		userId: params.userId,
		email: params.userEmail,
		amount: JAMIFY_PRO_PLAN.priceInCents,
		currency: JAMIFY_PRO_PLAN.currency,
		status: "completed",
		createdAt: Date.now(),
	};

	localStorage.setItem(
		"jamify-pending-payment",
		JSON.stringify(paymentSession),
	);

	return {
		status: "success",
		sessionId: paymentSession.id,
	};
}

/**
 * Verify if a payment was completed successfully.
 * Checks URL parameters for Stripe Checkout redirect result.
 */
export function checkPaymentStatus(): {
	isPaymentReturn: boolean;
	status: PaymentStatus;
	sessionId?: string;
} {
	const urlParams = new URLSearchParams(window.location.search);
	const paymentParam = urlParams.get("payment");
	const sessionId = urlParams.get("session_id") || undefined;

	if (paymentParam === "success") {
		return { isPaymentReturn: true, status: "success", sessionId };
	}

	if (paymentParam === "cancelled") {
		return { isPaymentReturn: true, status: "cancelled" };
	}

	return { isPaymentReturn: false, status: "idle" };
}

/**
 * Clean up payment URL parameters after processing
 */
export function clearPaymentParams(): void {
	const url = new URL(window.location.href);
	url.searchParams.delete("payment");
	url.searchParams.delete("session_id");
	window.history.replaceState({}, document.title, url.toString());
}

/**
 * Get stored pending payment session (for demo flow)
 */
export function getPendingPayment(): {
	id: string;
	userId: string;
	email: string;
	amount: number;
	currency: string;
	status: string;
	createdAt: number;
} | null {
	const stored = localStorage.getItem("jamify-pending-payment");
	if (!stored) return null;
	try {
		return JSON.parse(stored);
	} catch {
		return null;
	}
}

/**
 * Clear pending payment session
 */
export function clearPendingPayment(): void {
	localStorage.removeItem("jamify-pending-payment");
}

/**
 * Format price for display in BRL
 */
export function formatPrice(cents: number): string {
	return new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(cents / 100);
}

/**
 * Check if Stripe is fully configured for production payments
 */
export function isStripeConfigured(): boolean {
	return !!(
		import.meta.env.VITE_STRIPE_PAYMENT_LINK ||
		import.meta.env.VITE_STRIPE_CHECKOUT_API
	);
}
