import type { ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class TelegramMarkdownSenderApi implements ICredentialType {
	name = 'telegramMarkdownSenderApi';

	displayName = 'Telegram Markdown Sender API';

	icon = 'file:../nodes/TelegramMarkdownSender/TelegramMarkdownSender.svg' as const;

	documentationUrl = 'https://core.telegram.org/bots#botfather';

	properties: INodeProperties[] = [
		{
			displayName: 'Bot Token',
			name: 'botToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Telegram Bot Token from BotFather',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.telegram.org',
			description: 'Telegram Bot API Base URL (change for self-hosted API server)',
		},
	];

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}/bot{{$credentials.botToken}}',
			url: '/getMe',
			method: 'GET',
		},
	};
}
