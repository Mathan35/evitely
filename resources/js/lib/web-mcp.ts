import { router } from '@inertiajs/react';

/**
 * WebMCP (https://webmachinelearning.github.io/webmcp/): expose a few safe,
 * read-only tools to in-browser agents through navigator.modelContext.
 * The same tools are served over HTTP at POST /mcp.
 */

type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean };

type WebMcpTool = {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations?: Record<string, boolean>;
    execute: (input: Record<string, unknown>) => Promise<ToolResult> | ToolResult;
};

type ModelContext = {
    registerTool?: (tool: WebMcpTool) => unknown;
    provideContext?: (context: { tools: WebMcpTool[] }) => unknown;
};

const NAVIGABLE_PATHS = ['/', '/designs', '/designs/weddings', '/about', '/contact', '/support', '/privacy', '/terms', '/refund', '/cancellation', '/cookies'];

const EVENT_SLUGS = ['wedding', 'birthday', 'corporate', 'baby-shower', 'party', 'graduation', 'bridal-shower', 'housewarming', 'custom'];

let registered = false;

function text(value: unknown, isError = false): ToolResult {
    return {
        content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
        ...(isError ? { isError: true } : {}),
    };
}

async function callServerTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
    try {
        const response = await fetch('/mcp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
        });
        const body = (await response.json()) as { result?: ToolResult; error?: { message: string } };

        if (body.result) {
            return body.result;
        }

        return text(body.error?.message ?? 'Tool call failed.', true);
    } catch {
        return text('Could not reach the Invidora tool endpoint.', true);
    }
}

function buildTools(): WebMcpTool[] {
    const readOnly = { readOnlyHint: true };

    return [
        {
            name: 'get_site_info',
            description: 'What Invidora is, how pricing works at a high level, contact details and key page URLs.',
            inputSchema: { type: 'object', properties: {}, additionalProperties: false },
            annotations: readOnly,
            execute: () => callServerTool('get_site_info', {}),
        },
        {
            name: 'list_event_types',
            description: 'List the celebration types (wedding, birthday, baby shower, ...) with invitation designs and their gallery URLs.',
            inputSchema: { type: 'object', properties: {}, additionalProperties: false },
            annotations: readOnly,
            execute: () => callServerTool('list_event_types', {}),
        },
        {
            name: 'search_invitation_designs',
            description: 'Search invitation card and guest-website designs by event type, kind ("card" or "link") and a text query.',
            inputSchema: {
                type: 'object',
                properties: {
                    event_type: { type: 'string', enum: EVENT_SLUGS },
                    kind: { type: 'string', enum: ['card', 'link'] },
                    query: { type: 'string' },
                    limit: { type: 'integer', minimum: 1, maximum: 24 },
                },
                additionalProperties: false,
            },
            annotations: readOnly,
            execute: (input) => callServerTool('search_invitation_designs', input),
        },
        {
            name: 'open_page',
            description: 'Navigate this browser tab to a public Invidora page (home, designs, about, contact, support or a policy page).',
            inputSchema: {
                type: 'object',
                properties: { path: { type: 'string', enum: NAVIGABLE_PATHS } },
                required: ['path'],
                additionalProperties: false,
            },
            execute: (input) => {
                const path = String(input.path ?? '');

                if (!NAVIGABLE_PATHS.includes(path)) {
                    return text(`Unsupported path. Choose one of: ${NAVIGABLE_PATHS.join(', ')}`, true);
                }

                router.visit(path);

                return text(`Navigating to ${path}`);
            },
        },
    ];
}

let retryScheduled = false;

export function registerWebMcpTools(): void {
    if (registered || typeof navigator === 'undefined') {
        return;
    }

    const modelContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;

    if (!modelContext) {
        // Some agent runtimes attach navigator.modelContext after first script run.
        if (!retryScheduled && typeof window !== 'undefined') {
            retryScheduled = true;
            window.addEventListener('load', () => registerWebMcpTools(), { once: true });
        }

        return;
    }

    registered = true;

    try {
        if (typeof modelContext.registerTool === 'function') {
            for (const tool of buildTools()) {
                try {
                    modelContext.registerTool(tool);
                } catch {
                    // Duplicate registration (e.g. HMR) — ignore.
                }
            }
        } else if (typeof modelContext.provideContext === 'function') {
            modelContext.provideContext({ tools: buildTools() });
        }
    } catch {
        // Agents are optional; never break the page.
    }
}
