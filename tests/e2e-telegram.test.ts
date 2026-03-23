/**
 * E2E Test with mocked n8n interfaces + real Telegram API
 *
 * Mocks IExecuteFunctions to simulate n8n node execution context,
 * then calls the actual Telegram Bot API using credentials from .env.test
 */

import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';

// ─── Load .env.test ───
const envPath = path.resolve(__dirname, '..', '.env.test');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env: Record<string, string> = {};
for (const line of envContent.split('\n')) {
	const trimmed = line.trim();
	if (!trimmed || trimmed.startsWith('#')) continue;
	const eqIdx = trimmed.indexOf('=');
	if (eqIdx > 0) {
		env[trimmed.substring(0, eqIdx)] = trimmed.substring(eqIdx + 1);
	}
}

const BOT_TOKEN = env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = env.TELEGRAM_CHAT_ID;

if (!BOT_TOKEN || !CHAT_ID) {
	console.error('ERROR: TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID required in .env.test');
	process.exit(1);
}

// ─── Simple HTTP request helper (no axios dependency) ───
function httpRequest(options: {
	method: string;
	url: string;
	body?: Record<string, unknown>;
	json?: boolean;
}): Promise<Record<string, unknown>> {
	return new Promise((resolve, reject) => {
		const urlObj = new URL(options.url);
		const bodyStr = options.body ? JSON.stringify(options.body) : undefined;

		const reqOptions: https.RequestOptions = {
			hostname: urlObj.hostname,
			port: urlObj.port || 443,
			path: urlObj.pathname + urlObj.search,
			method: options.method,
			headers: {
				'Content-Type': 'application/json',
				...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
			},
		};

		const req = (urlObj.protocol === 'https:' ? https : http).request(
			reqOptions,
			(res) => {
				let data = '';
				res.on('data', (chunk: Buffer) => (data += chunk.toString()));
				res.on('end', () => {
					try {
						resolve(JSON.parse(data));
					} catch {
						reject(new Error(`Failed to parse response: ${data}`));
					}
				});
			},
		);

		req.on('error', reject);
		if (bodyStr) req.write(bodyStr);
		req.end();
	});
}

// ─── Mock n8n IExecuteFunctions ───
interface MockNodeParams {
	[key: string]: unknown;
}

class MockExecuteFunctions {
	private params: MockNodeParams;
	private credentials: Record<string, unknown>;
	private continueOnFailFlag: boolean;

	helpers = {
		httpRequest: httpRequest,
		assertBinaryData: () => {
			throw new Error('Binary data not available in test');
		},
		getBinaryDataBuffer: async () => {
			throw new Error('Binary data not available in test');
		},
	};

	constructor(
		params: MockNodeParams,
		credentials: Record<string, unknown>,
		continueOnFailFlag = false,
	) {
		this.params = params;
		this.credentials = credentials;
		this.continueOnFailFlag = continueOnFailFlag;
	}

	getInputData() {
		return [{ json: {} }];
	}

	getNodeParameter(name: string, _itemIndex: number, defaultValue?: unknown): unknown {
		if (name in this.params) return this.params[name];
		if (defaultValue !== undefined) return defaultValue;
		throw new Error(`Parameter '${name}' not found`);
	}

	async getCredentials(_name: string): Promise<Record<string, unknown>> {
		return this.credentials;
	}

	getNode() {
		return { name: 'TestNode', type: 'telegramMarkdownSender', typeVersion: 1 };
	}

	continueOnFail(): boolean {
		return this.continueOnFailFlag;
	}
}

// ─── Import node class ───
import { TelegramMarkdownSender } from '../nodes/TelegramMarkdownSender/TelegramMarkdownSender.node';

// ─── Test runner ───
let passed = 0;
let failed = 0;
const results: { name: string; status: string; detail?: string }[] = [];

async function runTest(name: string, fn: () => Promise<void>) {
	try {
		await fn();
		passed++;
		results.push({ name, status: 'PASS' });
		console.log(`  ✅ ${name}`);
	} catch (error) {
		failed++;
		const msg = (error as Error).message;
		results.push({ name, status: 'FAIL', detail: msg });
		console.log(`  ❌ ${name}: ${msg}`);
	}
}

function assert(condition: boolean, message: string) {
	if (!condition) throw new Error(message);
}

// ─── Tests ───
async function main() {
	const credentials = {
		botToken: BOT_TOKEN,
		baseUrl: 'https://api.telegram.org',
	};

	const node = new TelegramMarkdownSender();

	console.log('\n═══════════════════════════════════════════');
	console.log('  n8n Telegram Markdown Sender E2E Tests');
	console.log('═══════════════════════════════════════════\n');

	// ── TC-3.1: Credential validation (getMe) ──
	await runTest('TC-3.1: Credential validation (getMe)', async () => {
		const response = await httpRequest({
			method: 'GET',
			url: `https://api.telegram.org/bot${BOT_TOKEN}/getMe`,
			json: true,
		});
		assert(response.ok === true, `getMe failed: ${JSON.stringify(response)}`);
		const result = response.result as Record<string, unknown>;
		assert(typeof result.id === 'number', 'Bot ID should be a number');
		console.log(`    Bot: @${result.username} (ID: ${result.id})`);
	});

	// ── TC-3.2: Credential failure (invalid token) ──
	await runTest('TC-3.2: Credential failure (invalid token)', async () => {
		const response = await httpRequest({
			method: 'GET',
			url: 'https://api.telegram.org/botINVALID_TOKEN/getMe',
			json: true,
		});
		assert(response.ok === false, 'Should fail with invalid token');
		assert(
			(response.error_code as number) === 401 || (response.error_code as number) === 404,
			`Expected 401 or 404, got ${response.error_code}`,
		);
	});

	// ── TC-3.3: sendMessage basic (MarkdownV2) ──
	await runTest('TC-3.3: sendMessage basic (MarkdownV2)', async () => {
		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: CHAT_ID,
			markdownText: '**Hello** from _n8n node_ test!\n\n- Item 1\n- Item 2\n- `code here`',
			parseMode: 'MarkdownV2',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(output.success === true, `sendMessage failed: ${JSON.stringify(output)}`);
		assert(typeof output.messageId === 'number', 'messageId should be a number');
		console.log(`    messageId: ${output.messageId}`);
	});

	// wait to avoid rate limit
	await sleep(1500);

	// ── TC-3.5: sendMessage HTML mode ──
	await runTest('TC-3.5: sendMessage HTML mode', async () => {
		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: CHAT_ID,
			markdownText: '# HTML Mode Test\n\n**Bold** and _italic_ and ~~strikethrough~~\n\n> Blockquote text',
			parseMode: 'HTML',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(output.success === true, `HTML sendMessage failed: ${JSON.stringify(output)}`);
		console.log(`    messageId: ${output.messageId}`);
	});

	await sleep(1500);

	// ── TC-3.6: sendPhoto with URL ──
	await runTest('TC-3.6: sendPhoto with URL + caption', async () => {
		const params: MockNodeParams = {
			operation: 'sendPhoto',
			chatId: CHAT_ID,
			photoSource: 'url',
			photoUrl: 'https://picsum.photos/200',
			caption: '**Photo test** from _n8n node_',
			parseMode: 'MarkdownV2',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(output.success === true, `sendPhoto failed: ${JSON.stringify(output)}`);
		console.log(`    messageId: ${output.messageId}`);
	});

	await sleep(1500);

	// ── TC-3.7: convertOnly ──
	await runTest('TC-3.7: convertOnly (MarkdownV2)', async () => {
		const params: MockNodeParams = {
			operation: 'convertOnly',
			markdownText: '# Title\n\n**bold** and _italic_\n\n- list item',
			outputFormat: 'MarkdownV2',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(typeof output.convertedText === 'string', 'convertedText should be string');
		assert((output.convertedText as string).includes('*Title*'), 'Should contain *Title*');
		assert(output.originalLength !== undefined, 'Should have originalLength');
		assert(output.convertedLength !== undefined, 'Should have convertedLength');
		console.log(`    converted: ${(output.convertedText as string).substring(0, 60)}...`);
	});

	// ── TC-3.7b: convertOnly (HTML) ──
	await runTest('TC-3.7b: convertOnly (HTML)', async () => {
		const params: MockNodeParams = {
			operation: 'convertOnly',
			markdownText: '**bold** text',
			outputFormat: 'HTML',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(
			(output.convertedText as string).includes('<b>bold</b>'),
			`Expected <b>bold</b>, got: ${output.convertedText}`,
		);
	});

	// ── TC-3.9: continueOnFail ──
	await runTest('TC-3.9: continueOnFail with invalid chatId', async () => {
		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: 'INVALID_CHAT_ID',
			markdownText: 'This should fail',
			parseMode: 'HTML',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials, true);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(typeof output.error === 'string', 'Should have error message');
		console.log(`    error: ${output.error}`);
	});

	// ── TC-3.10: additionalFields (disableNotification) ──
	await runTest('TC-3.10: additionalFields (silent message)', async () => {
		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: CHAT_ID,
			markdownText: '🔇 **Silent** message test (no notification)',
			parseMode: 'MarkdownV2',
			additionalFields: {
				disableNotification: true,
				protectContent: true,
			},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(output.success === true, `Silent message failed: ${JSON.stringify(output)}`);
		console.log(`    messageId: ${output.messageId} (silent + protected)`);
	});

	await sleep(1500);

	// ── TC-3.4: sendMessage large split ──
	await runTest('TC-3.4: sendMessage large content (split)', async () => {
		const longContent =
			'# Large Message Split Test\n\n' +
			Array.from({ length: 100 }, (_, i) => `${i + 1}. This is line number ${i + 1} with some content to fill up the message and trigger splitting behavior.`).join('\n') +
			'\n\n---\n\n# Section Two\n\n' +
			Array.from({ length: 100 }, (_, i) => `- Bullet ${i + 1}: More content here to ensure we exceed the 4096 character limit.`).join('\n');

		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: CHAT_ID,
			markdownText: longContent,
			parseMode: 'HTML',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(output.success === true, `Split message failed: ${JSON.stringify(output)}`);
		assert(output.isSplit === true, 'Should be split');
		assert((output.totalChunks as number) > 1, 'Should have multiple chunks');
		const ids = output.messageIds as number[];
		assert(ids.length > 1, 'Should have multiple messageIds');
		console.log(`    chunks: ${output.totalChunks}, messageIds: [${ids.join(', ')}]`);
	});

	// ── TC-empty: empty markdown ──
	await runTest('TC-empty: empty markdown error', async () => {
		const params: MockNodeParams = {
			operation: 'sendMessage',
			chatId: CHAT_ID,
			markdownText: '',
			parseMode: 'HTML',
			additionalFields: {},
		};
		const mock = new MockExecuteFunctions(params, credentials, true);
		const result = await node.execute.call(mock as any);
		const output = result[0][0].json as Record<string, unknown>;
		assert(typeof output.error === 'string', 'Should have error for empty markdown');
		assert(
			(output.error as string).includes('empty'),
			`Error should mention empty: ${output.error}`,
		);
	});

	// ── Summary ──
	console.log('\n═══════════════════════════════════════════');
	console.log(`  Results: ${passed} passed, ${failed} failed / ${passed + failed} total`);
	console.log('═══════════════════════════════════════════');

	if (failed > 0) {
		console.log('\n  Failed tests:');
		for (const r of results) {
			if (r.status === 'FAIL') {
				console.log(`    ❌ ${r.name}: ${r.detail}`);
			}
		}
	}

	console.log('');
	process.exit(failed > 0 ? 1 : 0);
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => {
		const timer = setTimeout(resolve, ms); // eslint-disable-line
		timer;
	});
}

main().catch((err) => {
	console.error('Fatal error:', err);
	process.exit(1);
});
