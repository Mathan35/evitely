<?php

namespace App\Http\Controllers;

use App\Support\AgentTools;
use App\Support\DesignGallery;
use App\Support\SiteIdentity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use InvalidArgumentException;

/**
 * Machine-facing endpoints: /llms.txt, the MCP server card and a small
 * read-only MCP (JSON-RPC over HTTP) server.
 */
class AgentController extends Controller
{
    private const CORS = [
        'Access-Control-Allow-Origin' => '*',
        'Access-Control-Allow-Methods' => 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers' => 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
    ];

    public function llms(): Response
    {
        $name = SiteIdentity::name();
        $lines = [
            "# {$name}",
            '',
            '> '.SiteIdentity::tagline().' Invitation cards are free; guest websites include a free trial.',
            '',
            "{$name} lets hosts design animated invitation cards and full guest websites (countdown, schedule, map, RSVP, photo wall) for weddings, birthdays, baby showers and more, then share them by link or WhatsApp.",
            '',
            '## Key pages',
            '- ['.$name.' home]('.url('/').'): What the product does, pricing and FAQs',
            '- [All invitation designs]('.url('/designs').'): Browse every event type',
            '- [Wedding invitation formats]('.url('/designs/weddings').'): Cards vs guest websites for weddings',
            '',
            '## Designs by event',
        ];

        foreach (DesignGallery::nav() as $item) {
            $lines[] = '- ['.$item['name'].' designs]('.url($item['href']).')';
        }

        $lines[] = '';
        $lines[] = '## Company and policies';

        foreach (SiteIdentity::trustLinks() as $link) {
            $lines[] = '- ['.$link['label'].']('.url($link['path']).')';
        }

        $lines[] = '';
        $lines[] = '## For agents';
        $lines[] = '- [MCP server card]('.url('/.well-known/mcp/server-card.json').'): Capabilities and endpoint of the read-only MCP server';
        $lines[] = '- [MCP endpoint]('.url('/mcp').'): JSON-RPC over HTTP (tools: get_site_info, list_event_types, search_invitation_designs)';
        $lines[] = '- [Sitemap]('.url('/sitemap.xml').')';
        $lines[] = '- Any page can be requested as Markdown with the header `Accept: text/markdown`.';
        $lines[] = '';
        $lines[] = '## Contact';

        $contact = SiteIdentity::contact();
        if ($contact['email']) {
            $lines[] = '- Email: '.$contact['email'];
        }
        if ($contact['phone']) {
            $lines[] = '- Phone: '.$contact['phone'];
        }
        $lines[] = '- [Contact page]('.url('/contact').')';
        $lines[] = '';
        $lines[] = '## Usage';
        $lines[] = 'Public marketing pages may be used for search and AI answers (see Content-Signal in '.url('/robots.txt').'). Do not use them to train models.';
        $lines[] = '';

        return response(implode("\n", $lines), 200, [
            'Content-Type' => 'text/markdown; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
            ...self::CORS,
        ]);
    }

    public function serverCard(): JsonResponse
    {
        $mcp = (array) config('seo.mcp');
        $endpoint = url('/mcp');

        $card = [
            '$schema' => 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
            'name' => $mcp['name'],
            'title' => SiteIdentity::name().' invitation gallery',
            'version' => $mcp['version'],
            'description' => 'Read-only MCP server for the '.SiteIdentity::name().' invitation gallery: browse event types and search card and guest-website designs.',
            'protocolVersion' => $mcp['protocol_version'],
            'serverInfo' => [
                'name' => $mcp['name'],
                'title' => SiteIdentity::name(),
                'version' => $mcp['version'],
            ],
            'endpoint' => $endpoint,
            'url' => $endpoint,
            'transport' => ['type' => 'streamable-http', 'endpoint' => $endpoint],
            'capabilities' => [
                'tools' => ['listChanged' => false],
            ],
            'authentication' => ['required' => false],
            'tools' => array_map(
                static fn (array $tool): array => ['name' => $tool['name'], 'description' => $tool['description']],
                AgentTools::definitions(),
            ),
            'iconUrl' => url('/icons/icon-512.png'),
            'documentationUrl' => url('/llms.txt'),
            'homepage' => url('/'),
            'contact' => array_filter(SiteIdentity::contact()),
        ];

        return response()->json($card, 200, [
            'Cache-Control' => 'public, max-age=3600',
            ...self::CORS,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    }

    public function options(): Response
    {
        return response('', 204, self::CORS);
    }

    public function mcpInfo(): JsonResponse
    {
        return response()->json([
            'error' => 'This MCP endpoint accepts JSON-RPC 2.0 requests via POST.',
            'server_card' => url('/.well-known/mcp/server-card.json'),
        ], 405, ['Allow' => 'POST, OPTIONS', ...self::CORS]);
    }

    public function mcp(Request $request): JsonResponse|Response
    {
        $payload = json_decode($request->getContent(), true);

        if (! is_array($payload)) {
            return $this->rpcResponse($this->rpcError(null, -32700, 'Parse error'));
        }

        // Batch of requests.
        if (array_is_list($payload) && $payload !== []) {
            $responses = array_values(array_filter(array_map(
                fn ($message) => is_array($message) ? $this->handleMessage($message) : $this->rpcError(null, -32600, 'Invalid Request'),
                $payload,
            )));

            return $responses === [] ? response('', 202, self::CORS) : $this->rpcResponse($responses);
        }

        $response = $this->handleMessage($payload);

        return $response === null ? response('', 202, self::CORS) : $this->rpcResponse($response);
    }

    /**
     * @param  array<string, mixed>  $message
     * @return array<string, mixed>|null
     */
    private function handleMessage(array $message): ?array
    {
        $id = $message['id'] ?? null;
        $method = $message['method'] ?? null;
        $isNotification = ! array_key_exists('id', $message);

        if (($message['jsonrpc'] ?? null) !== '2.0' || ! is_string($method)) {
            return $this->rpcError($id, -32600, 'Invalid Request');
        }

        if ($isNotification) {
            return null;
        }

        $params = is_array($message['params'] ?? null) ? $message['params'] : [];

        return match ($method) {
            'initialize' => $this->rpcResult($id, [
                'protocolVersion' => config('seo.mcp.protocol_version'),
                'capabilities' => ['tools' => ['listChanged' => false]],
                'serverInfo' => [
                    'name' => config('seo.mcp.name'),
                    'title' => SiteIdentity::name(),
                    'version' => config('seo.mcp.version'),
                ],
                'instructions' => 'Read-only tools for browsing '.SiteIdentity::name().' invitation designs. No authentication required.',
            ]),
            'ping' => $this->rpcResult($id, new \stdClass),
            'tools/list' => $this->rpcResult($id, ['tools' => AgentTools::definitions()]),
            'tools/call' => $this->callTool($id, $params),
            default => $this->rpcError($id, -32601, "Method not found: {$method}"),
        };
    }

    /**
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    private function callTool(mixed $id, array $params): array
    {
        $name = (string) ($params['name'] ?? '');
        $arguments = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];

        try {
            $result = AgentTools::run($name, $arguments);
        } catch (InvalidArgumentException $e) {
            return $this->rpcResult($id, [
                'content' => [['type' => 'text', 'text' => $e->getMessage()]],
                'isError' => true,
            ]);
        }

        return $this->rpcResult($id, [
            'content' => [['type' => 'text', 'text' => json_encode($result, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)]],
            'structuredContent' => $result,
            'isError' => false,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function rpcResult(mixed $id, mixed $result): array
    {
        return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result];
    }

    /**
     * @return array<string, mixed>
     */
    private function rpcError(mixed $id, int $code, string $message): array
    {
        return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]];
    }

    /**
     * @param  array<mixed>  $body
     */
    private function rpcResponse(array $body): JsonResponse
    {
        return response()->json($body, 200, self::CORS, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
