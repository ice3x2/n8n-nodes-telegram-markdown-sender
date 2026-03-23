import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError, sleep } from 'n8n-workflow';

import { convertMarkdown, type ParseMode } from './utils/markdownConverter';
import { prepareMarkdownChunks } from './utils/markdownSplitter';

export class TelegramMarkdownSender implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Telegram Markdown Sender',
		name: 'telegramMarkdownSender',
		icon: 'file:TelegramMarkdownSender.svg',
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description:
			'Send Markdown messages to Telegram with automatic MarkdownV2/HTML conversion',
		defaults: {
			name: 'Telegram Markdown Sender',
		},
		inputs: ['main'],
		outputs: ['main'],
		usableAsTool: true,
		credentials: [
			{
				name: 'telegramMarkdownSenderApi',
				required: true,
			},
		],
		properties: [
			// Operation
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Send Message',
						value: 'sendMessage',
						action: 'Send markdown message',
						description: 'Send a Markdown message to Telegram',
					},
					{
						name: 'Send Photo',
						value: 'sendPhoto',
						action: 'Send photo with markdown caption',
						description: 'Send a photo with Markdown caption to Telegram',
					},
					{
						name: 'Convert Only',
						value: 'convertOnly',
						action: 'Convert markdown without sending',
						description: 'Convert Markdown to Telegram format without sending',
					},
				],
				default: 'sendMessage',
			},

			// Chat ID
			{
				displayName: 'Chat ID',
				name: 'chatId',
				type: 'string',
				default: '',
				required: true,
				placeholder: '-1001234567890',
				description:
					'Chat ID or @channel username. Can use expression to get from previous node.',
				displayOptions: {
					show: {
						operation: ['sendMessage', 'sendPhoto'],
					},
				},
			},

			// Markdown Text (sendMessage)
			{
				displayName: 'Markdown Text',
				name: 'markdownText',
				type: 'string',
				typeOptions: {
					rows: 6,
				},
				default: '',
				required: true,
				description:
					'Standard Markdown text. You can paste AI output (ChatGPT, Claude) directly.',
				displayOptions: {
					show: {
						operation: ['sendMessage'],
					},
				},
			},

			// Markdown Text (convertOnly)
			{
				displayName: 'Markdown Text',
				name: 'markdownText',
				type: 'string',
				typeOptions: {
					rows: 6,
				},
				default: '',
				required: true,
				description: 'Standard Markdown text to convert',
				displayOptions: {
					show: {
						operation: ['convertOnly'],
					},
				},
			},

			// Parse Mode (sendMessage, sendPhoto)
			{
				displayName: 'Parse Mode',
				name: 'parseMode',
				type: 'options',
				options: [
					{ name: 'MarkdownV2', value: 'MarkdownV2' },
					{ name: 'HTML', value: 'HTML' },
				],
				default: 'MarkdownV2',
				description: 'Telegram message parse mode',
				displayOptions: {
					show: {
						operation: ['sendMessage', 'sendPhoto'],
					},
				},
			},

			// Output Format (convertOnly)
			{
				displayName: 'Output Format',
				name: 'outputFormat',
				type: 'options',
				options: [
					{ name: 'MarkdownV2', value: 'MarkdownV2' },
					{ name: 'HTML', value: 'HTML' },
				],
				default: 'MarkdownV2',
				description: 'Target conversion format',
				displayOptions: {
					show: {
						operation: ['convertOnly'],
					},
				},
			},

			// Photo Source
			{
				displayName: 'Photo Source',
				name: 'photoSource',
				type: 'options',
				options: [
					{ name: 'URL', value: 'url' },
					{ name: 'Binary Data', value: 'binaryData' },
				],
				default: 'url',
				description: 'Source of the photo to send',
				displayOptions: {
					show: {
						operation: ['sendPhoto'],
					},
				},
			},

			// Photo URL
			{
				displayName: 'Photo URL',
				name: 'photoUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'https://example.com/image.jpg',
				description: 'URL of the photo to send',
				displayOptions: {
					show: {
						operation: ['sendPhoto'],
						photoSource: ['url'],
					},
				},
			},

			// Binary Property Name
			{
				displayName: 'Binary Property',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				description: 'Name of the binary property containing the photo',
				displayOptions: {
					show: {
						operation: ['sendPhoto'],
						photoSource: ['binaryData'],
					},
				},
			},

			// Caption
			{
				displayName: 'Caption',
				name: 'caption',
				type: 'string',
				typeOptions: {
					rows: 4,
				},
				default: '',
				description: 'Markdown caption for the photo (max 1024 chars)',
				displayOptions: {
					show: {
						operation: ['sendPhoto'],
					},
				},
			},

			// Additional Fields
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: {
						operation: ['sendMessage', 'sendPhoto'],
					},
				},
				options: [
					{
						displayName: 'Disable Link Preview',
						name: 'disableLinkPreview',
						type: 'boolean',
						default: false,
						description: 'Whether to disable link previews',
						displayOptions: {
							show: {
								'/operation': ['sendMessage'],
							},
						},
					},
					{
						displayName: 'Disable Notification',
						name: 'disableNotification',
						type: 'boolean',
						default: false,
						description: 'Whether to send the message silently',
					},
					{
						displayName: 'Has Spoiler',
						name: 'hasSpoiler',
						type: 'boolean',
						default: false,
						description: 'Whether the photo should be covered with a spoiler animation',
						displayOptions: {
							show: {
								'/operation': ['sendPhoto'],
							},
						},
					},
					{
						displayName: 'Message Thread ID',
						name: 'messageThreadId',
						type: 'number',
						default: 0,
						description: 'Unique identifier for the target message thread (topic) of the forum',
					},
					{
						displayName: 'Protect Content',
						name: 'protectContent',
						type: 'boolean',
						default: false,
						description: 'Whether to protect the content from forwarding and saving',
					},
					{
						displayName: 'Reply Markup',
						name: 'replyMarkup',
						type: 'json',
						default: '',
						description: 'Custom keyboard markup as JSON',
					},
					{
						displayName: 'Reply To Message ID',
						name: 'replyToMessageId',
						type: 'number',
						default: 0,
						description: 'ID of the message to reply to',
						displayOptions: {
							show: {
								'/operation': ['sendMessage'],
							},
						},
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const credentials = await this.getCredentials('telegramMarkdownSenderApi');
				const botToken = credentials.botToken as string;
				const baseUrl =
					(credentials.baseUrl as string) || 'https://api.telegram.org';

				let result: IDataObject;

				if (operation === 'sendMessage') {
					result = await sendMessage.call(this, i, botToken, baseUrl);
				} else if (operation === 'sendPhoto') {
					result = await sendPhoto.call(this, i, botToken, baseUrl);
				} else if (operation === 'convertOnly') {
					result = doConvertOnly.call(this, i);
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`Unknown operation: ${operation}`,
						{ itemIndex: i },
					);
				}

				returnData.push({ json: result, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw new NodeOperationError(this.getNode(), error as Error, {
					itemIndex: i,
				});
			}
		}

		return [returnData];
	}
}

async function sendMessage(
	this: IExecuteFunctions,
	itemIndex: number,
	botToken: string,
	baseUrl: string,
): Promise<IDataObject> {
	const chatId = this.getNodeParameter('chatId', itemIndex) as string;
	const markdownText = this.getNodeParameter('markdownText', itemIndex) as string;
	const parseMode = this.getNodeParameter('parseMode', itemIndex) as ParseMode;
	const additionalFields = this.getNodeParameter(
		'additionalFields',
		itemIndex,
	) as IDataObject;

	if (!markdownText || markdownText.trim() === '') {
		throw new NodeOperationError(this.getNode(), 'Markdown content is empty');
	}

	const chunks = prepareMarkdownChunks(markdownText, parseMode);
	const messageIds: number[] = [];

	for (let ci = 0; ci < chunks.length; ci++) {
		const convertedChunk = convertMarkdown(chunks[ci], parseMode);

		const body: IDataObject = {
			chat_id: chatId,
			text: convertedChunk,
			parse_mode: parseMode,
		};

		if (additionalFields.disableNotification) {
			body.disable_notification = true;
		}
		if (additionalFields.protectContent) {
			body.protect_content = true;
		}
		if (additionalFields.disableLinkPreview) {
			body.link_preview_options = { is_disabled: true };
		}
		if (additionalFields.replyToMessageId) {
			body.reply_parameters = {
				message_id: additionalFields.replyToMessageId,
			};
		}
		if (additionalFields.messageThreadId) {
			body.message_thread_id = additionalFields.messageThreadId;
		}
		if (additionalFields.replyMarkup) {
			body.reply_markup =
				typeof additionalFields.replyMarkup === 'string'
					? JSON.parse(additionalFields.replyMarkup)
					: additionalFields.replyMarkup;
		}

		const options: IHttpRequestOptions = {
			method: 'POST',
			url: `${baseUrl}/bot${botToken}/sendMessage`,
			body,
			json: true,
		};

		const response = (await this.helpers.httpRequest(options)) as IDataObject;

		if (!response.ok) {
			throw new NodeOperationError(
				this.getNode(),
				`Telegram API error: ${(response.description as string) || 'Unknown error'}`,
			);
		}

		const resultData = response.result as IDataObject;
		messageIds.push(resultData.message_id as number);

		// Rate limit: wait between chunks
		if (ci < chunks.length - 1) {
			await sleep(1000);
		}
	}

	return {
		success: true,
		messageId: messageIds.length === 1 ? messageIds[0] : undefined,
		messageIds,
		isSplit: chunks.length > 1,
		totalChunks: chunks.length,
	};
}

async function sendPhoto(
	this: IExecuteFunctions,
	itemIndex: number,
	botToken: string,
	baseUrl: string,
): Promise<IDataObject> {
	const chatId = this.getNodeParameter('chatId', itemIndex) as string;
	const photoSource = this.getNodeParameter('photoSource', itemIndex) as string;
	const caption = this.getNodeParameter('caption', itemIndex, '') as string;
	const parseMode = this.getNodeParameter('parseMode', itemIndex) as ParseMode;
	const additionalFields = this.getNodeParameter(
		'additionalFields',
		itemIndex,
	) as IDataObject;

	const body: IDataObject = {
		chat_id: chatId,
	};

	if (photoSource === 'url') {
		const photoUrl = this.getNodeParameter('photoUrl', itemIndex) as string;
		body.photo = photoUrl;
	} else {
		const binaryPropertyName = this.getNodeParameter(
			'binaryPropertyName',
			itemIndex,
		) as string;
		const binaryData = this.helpers.assertBinaryData(itemIndex, binaryPropertyName);
		const dataBuffer = await this.helpers.getBinaryDataBuffer(
			itemIndex,
			binaryPropertyName,
		);
		body.photo = {
			value: dataBuffer,
			options: {
				filename: binaryData.fileName || 'photo.jpg',
				contentType: binaryData.mimeType || 'image/jpeg',
			},
		};
	}

	if (caption && caption.trim() !== '') {
		body.caption = convertMarkdown(caption, parseMode);
		body.parse_mode = parseMode;
	}

	if (additionalFields.disableNotification) {
		body.disable_notification = true;
	}
	if (additionalFields.protectContent) {
		body.protect_content = true;
	}
	if (additionalFields.hasSpoiler) {
		body.has_spoiler = true;
	}
	if (additionalFields.messageThreadId) {
		body.message_thread_id = additionalFields.messageThreadId;
	}
	if (additionalFields.replyMarkup) {
		body.reply_markup =
			typeof additionalFields.replyMarkup === 'string'
				? JSON.parse(additionalFields.replyMarkup)
				: additionalFields.replyMarkup;
	}

	const options: IHttpRequestOptions = {
		method: 'POST',
		url: `${baseUrl}/bot${botToken}/sendPhoto`,
		body,
		json: true,
	};

	const response = (await this.helpers.httpRequest(options)) as IDataObject;

	if (!response.ok) {
		throw new NodeOperationError(
			this.getNode(),
			`Telegram API error: ${(response.description as string) || 'Unknown error'}`,
		);
	}

	const resultData = response.result as IDataObject;
	return {
		success: true,
		messageId: resultData.message_id,
	};
}

function doConvertOnly(this: IExecuteFunctions, itemIndex: number): IDataObject {
	const markdownText = this.getNodeParameter('markdownText', itemIndex) as string;
	const outputFormat = this.getNodeParameter(
		'outputFormat',
		itemIndex,
	) as ParseMode;

	if (!markdownText || markdownText.trim() === '') {
		throw new NodeOperationError(this.getNode(), 'Markdown content is empty');
	}

	const convertedText = convertMarkdown(markdownText, outputFormat);

	return {
		convertedText,
		originalLength: markdownText.length,
		convertedLength: convertedText.length,
	};
}
