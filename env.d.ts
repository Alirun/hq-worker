declare global {
	interface Env {
		ANTHROPIC_API_KEY: string;
		AWS_ACCESS_KEY_ID: string;
		AWS_SECRET_ACCESS_KEY: string;
	}
}

export {};
