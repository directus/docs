---
stableId: 743f74e7-194d-42de-a115-dc7edd37dd77
title: AI
description: Configuration for AI Assistant and Model Context Protocol (MCP) features.
---

:partial{content="config-env-vars"}

## AI Assistant

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `AI_ENABLED` | Whether AI Assistant features are available. Set to `false` to completely disable AI Assistant across the entire instance, hiding the sidebar for all users and disabling the settings for administrators. | `true` |

::callout{icon="i-lucide-info" color="info"}
When `AI_ENABLED` is set to `false`:
- The API routes for the assistant are not mounted
- AI Assistant sidebar is hidden from all users
- [AI Text and AI Image](/guides/flows/operations#ai-text) flow steps fail without calling the AI provider
- AI settings form displays a disabled notice

This is useful for compliance requirements where AI features must be completely hidden.
::

## Model Context Protocol

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `MCP_ENABLED` | Whether the Model Context Protocol server is available for system administrators to enable in project settings. Set to `false` to completely disable MCP functionality across the entire instance. | `true` |

::callout{icon="i-lucide-info" color="info"}
When `MCP_ENABLED` is set to `false`, the MCP server cannot be enabled through **Settings → AI → Model Context Protocol** in the admin interface, providing system administrators with complete control over AI integration features. See the [MCP Server](/guides/ai/mcp/installation) guide for more information.
::

## Model Context Protocol OAuth

MCP OAuth adds browser-based authorization for compatible MCP clients. From Directus 12.8.0, it is on by default, which mounts the OAuth discovery, authorization, token, registration, and revocation routes. Set `MCP_OAUTH_ENABLED` to `false` to turn it off.

MCP OAuth needs `PUBLIC_URL` to meet the [Public URL requirements](#public-url-requirements), because the OAuth URLs are built from it. Otherwise Directus turns MCP OAuth off at startup and logs a warning.

Client ID Metadata Document registration is on by default. Dynamic Client Registration is off; enable it with `MCP_OAUTH_DCR_ENABLED=true`. Both the environment variable and project setting must allow a registration mode before Directus advertises or accepts it.

**OAuth Enabled** and **Client ID Metadata Document** are on by default in **Settings** > **AI** > **Model Context Protocol**. Upgrading to Directus 12.8.0 or later turns both on for existing projects too, including projects that had them off. To keep MCP OAuth off, set `MCP_OAUTH_ENABLED=false`, or turn off **OAuth Enabled** in each project after upgrading. MCP itself stays off until an administrator enables **MCP Server**.

### Public URL Requirements

MCP clients compare OAuth URLs exactly, so MCP OAuth needs a stricter `PUBLIC_URL` than the rest of Directus. Write it the way a browser shows it:

- Start with `http://` or `https://` and a host, like `https://directus.example.com`. A path is allowed, like `https://example.com/directus`.
- Use lowercase letters in the scheme and host.
- Leave out the default port (`:443` for `https`, `:80` for `http`).
- Leave out query strings (`?`), fragments (`#`), usernames, and passwords.
- Leave out empty path segments (`//`), dot segments (`../`), and backslashes.
- Leave out spaces and non-ASCII characters. Use punycode for international domains.

If `PUBLIC_URL` breaks one of these rules, Directus turns MCP OAuth off at startup and logs a warning that names the problem:

```txt
"PUBLIC_URL" can't include the default port (:80 or :443). MCP OAuth is off until it's fixed.
```

`PUBLIC_URL` defaults to `/`, so self-hosted projects that don't set it log this warning. While MCP OAuth is off, **Settings** > **AI** > **Model Context Protocol** shows a notice in place of the **OAuth Enabled** setting. Setting `MCP_ENABLED=false` or `MCP_OAUTH_ENABLED=false` turns MCP OAuth off without the warning.

### MCP OAuth Variables

The MCP OAuth authorization endpoint and Dynamic Client Registration endpoint use dedicated rate limiter pools. See [Security & Limits](/configuration/security-limits#rate-limiting) for the `RATE_LIMITER_MCP_OAUTH_*` and `RATE_LIMITER_MCP_OAUTH_REGISTRATION_*` variables.

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `MCP_OAUTH_ENABLED` | Whether MCP OAuth routes are mounted. Requires a `PUBLIC_URL` that meets the [Public URL requirements](#public-url-requirements). Set to `false` to turn MCP OAuth off for the instance. | `true` |
| `MCP_OAUTH_AUTH_CODE_TTL` | How long an OAuth authorization code remains valid before the client exchanges it for tokens. | `60s` |
| `MCP_OAUTH_MAX_CLIENTS` | Maximum number of registered OAuth clients. Set to `0` to disable the limit. | `10000` |
| `MCP_OAUTH_CLIENT_UNUSED_TTL` | How long an unused registered client can remain before cleanup removes it. | `24h` |
| `MCP_OAUTH_CLIENT_IDLE_TTL` | How long an inactive registered client can remain after its last OAuth activity. Set to `0` to disable idle cleanup. | `0` |
| `MCP_OAUTH_REQUIRE_RESOURCE` | Whether authorization and refresh requests must explicitly include the MCP resource parameter. | `false` |
| `MCP_OAUTH_CLEANUP_SCHEDULE` | Cron schedule for removing expired authorization codes, expired OAuth grants, and stale clients. | `*/15 * * * *` |
| `MCP_OAUTH_ALLOWED_REDIRECT_DOMAINS` | Comma-separated domain allowlist for HTTPS OAuth redirect URIs. Leave empty to allow any valid HTTPS redirect URI. Loopback redirects and configured custom-scheme redirects are allowed separately. | `''` |
| `MCP_OAUTH_ALLOWED_CUSTOM_REDIRECTS` | Comma-separated allowlist of custom URI-scheme redirect authorities for desktop MCP clients. Set to an empty value to disable custom-scheme redirects. | `raycast://oauth,cursor://cursor.mcp,cursor://anysphere.cursor-mcp` |
| `MCP_OAUTH_DCR_ENABLED` | Whether Dynamic Client Registration can be enabled in project settings. | `false` |
| `MCP_OAUTH_CIMD_ENABLED` | Whether Client ID Metadata Document registration can be enabled in project settings. | `true` |
| `MCP_OAUTH_CIMD_ALLOW_HTTP` | Allow `http://` Client ID Metadata Document URLs. Keep disabled outside local development. | `false` |
| `MCP_OAUTH_CIMD_ALLOWED_DOMAINS` | Comma-separated list of domains allowed to use Client ID Metadata Document registration. Leave empty to allow any valid metadata document domain. | `''` |
| `MCP_OAUTH_CIMD_BLOCKED_TLDS` | Comma-separated list of top-level domains blocked for Client ID Metadata Document registration. | `test,localhost,invalid,example,local,onion` |

::callout{icon="i-lucide-book-open" color="primary" to="/guides/ai/mcp/oauth"}
Read the MCP OAuth guide for setup steps, client registration behavior, and revocation.
::

## Telemetry

Send AI Assistant traces to an external observability platform for monitoring usage, performance, and cost.

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `AI_TELEMETRY_ENABLED` | Enable OpenTelemetry-based tracing for AI Assistant requests. User IDs and Role ID will be included in traces. | `false` |
| `AI_TELEMETRY_PROVIDER` | Telemetry provider to use. Supported values: `langfuse`, `braintrust`. | `langfuse` |
| `AI_TELEMETRY_RECORD_IO` | Include full prompt inputs and response outputs in traces. | `false` |

::callout{icon="i-lucide-triangle-alert" color="warning"}
Enabling `AI_TELEMETRY_RECORD_IO` will send the full content of user messages and AI responses to your telemetry provider. Only enable this if your telemetry provider meets your data privacy requirements.
::

### Langfuse

Set `AI_TELEMETRY_PROVIDER` to `langfuse` (default).

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `LANGFUSE_SECRET_KEY` | Langfuse secret key. | — |
| `LANGFUSE_PUBLIC_KEY` | Langfuse public key. | — |
| `LANGFUSE_BASE_URL` | Langfuse API base URL. | `https://cloud.langfuse.com` |

### Braintrust

Set `AI_TELEMETRY_PROVIDER` to `braintrust`.

| Variable | Description | Default Value |
| -------- | ----------- | ------------- |
| `BRAINTRUST_API_KEY` | Braintrust API key. | — |
| `BRAINTRUST_PROJECT_NAME` | Braintrust project name for grouping traces. | — |
| `BRAINTRUST_API_URL` | Braintrust API URL. Only needed for self-hosted instances. | — |
