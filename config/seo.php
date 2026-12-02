<?php

return [

    /*
    | Content-Signal line published in robots.txt (contentsignals.org).
    | search = classic search indexing, ai-input = grounding / agent answers,
    | ai-train = model training.
    */
    'content_signal' => env('SEO_CONTENT_SIGNAL', 'search=yes, ai-input=yes, ai-train=no'),

    /*
    | Public contact details. Used in JSON-LD, llms.txt, the Contact page,
    | the MCP server card and the homepage footer.
    */
    'contact_email' => env('SEO_CONTACT_EMAIL', 'hello@invidora.com'),

    // Optional. Leave empty to omit telephone / tel: links everywhere.
    'contact_phone' => env('SEO_CONTACT_PHONE'),

    /*
    | Extra profile URLs for Organization.sameAs, comma separated.
    | Footer social links saved in the admin panel are merged in automatically.
    */
    'same_as' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('SEO_SAME_AS', '')),
    ))),

    'mcp' => [
        'name' => 'invidora',
        'version' => '1.0.0',
        'protocol_version' => '2025-06-18',
    ],

];
