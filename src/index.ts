import { getSandbox } from '@cloudflare/sandbox';
import { createOpencodeServer, proxyToOpencode } from '@cloudflare/sandbox/opencode';

export { Sandbox } from '@cloudflare/sandbox';

import type { Config } from '@opencode-ai/sdk';

const getConfig = (env: Env): Config => ({
  provider: {
    anthropic: {
      options: {
        apiKey: env.ANTHROPIC_API_KEY
      }
    }
  }
});

const SANDBOX_ID = 'opencode';
const WORK_DIR = '/home/user/agents';
const BUCKET_NAME = 'opencode-storage';
const STORAGE_MOUNT = '/root/.local/share/opencode/storage';

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const sandbox = getSandbox(env.Sandbox, SANDBOX_ID, {
			// sleepAfter: '5m',
		});

		// Mount R2 bucket for persistent storage (only if not already mounted)
		const mountCheck = await sandbox.exists(STORAGE_MOUNT);
		if (!mountCheck.exists) {
			await sandbox.mountBucket(BUCKET_NAME, STORAGE_MOUNT, {
				endpoint: `https://${env.CF_ACCOUNT_ID}.r2.cloudflarestorage.com`,
				credentials: {
					accessKeyId: env.AWS_ACCESS_KEY_ID,
					secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
				},
			});
		}

		// Set env vars for OpenCode
		await sandbox.setEnvVars({
			OPENCODE_DISABLE_LSP_DOWNLOAD: 'true'
		});

		// Start OpenCode server inside the container
		const server = await createOpencodeServer(sandbox, {
			directory: WORK_DIR,
			config: getConfig(env),
		});

		// Proxy requests to OpenCode's web UI / API
		return proxyToOpencode(request, sandbox, server);
	},
};





