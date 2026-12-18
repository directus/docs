---
stableId: d9e98a97-d820-4155-9c5a-cf29defe43c8
title: Cache
description: Configuration for internal and output caching.
---

:partial{content="config-env-vars"}

Directus has a built-in data-caching option. Enabling it caches API responses in your configured cache store, so subsequent matching requests are served straight from cache. Enabling cache also makes Directus return `Cache-Control` headers, allowing middleman servers (like CDNs) and browsers to cache responses depending on your setup.

Directus generates each cache key from the following request properties:

- **Directus version**
- **Current user ID** (or `null` for unauthenticated requests)
- **Request path** (excluding the raw query string)
- **Sanitized Directus query parameters** (or the GraphQL query and variables for `/graphql` requests)
- **Configured flow query parameters** for `GET` webhook flow triggers (`/flows/trigger/<uuid>`), limited to the parameter names configured on the flow trigger
- **Share ID**, when the request uses a share
- **Request IP address**, when an applicable access policy defines a matching IP access rule

Directus hashes only recognized, sanitized query parameters rather than the raw query string. Unknown query parameter values are ignored (unless configured on a webhook flow), so changing a random parameter's value (for example `?cb=1` vs `?cb=2`) does not create a new cache entry or bypass the cache. Adding the first query parameter to a bare URL can still produce a different cache key because Directus applies default query fields.

To bypass a cached response on a request, enable `CACHE_SKIP_ALLOWED` and send a `Cache-Control: no-store` header. Directus skips reading from the cache and can still store the fresh response.

::callout{icon="i-lucide-info"}
**Internal Caching**
In addition to data-caching, Directus also does some internal caching. Note `CACHE_SCHEMA` which is enabled by default.
This speed up the overall performance of Directus, as we don't want to introspect the whole database on every request.
::

::callout{icon="i-lucide-triangle-alert" color="warning"}
These settings are shared across all cache drivers. If `CACHE_ENABLED` is disabled, settings marked with **superscript 5** may be used by Directus's caching system. This behavior cannot be turned off.
::

::callout{icon="i-lucide-info"}
**Assets Cache**
`Cache-Control` and `Last-Modified` headers for the `/assets` endpoint are separate from the regular data-cache.
`Last-Modified` comes from `modified_on` DB field. This is useful as it's often possible to cache assets for far longer
than you would cache database content. To learn more, see [Files](/configuration/files).
::

| Variable                                       | Description                                                                                                               | Default Value                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `CACHE_ENABLED`                                | Whether or not data caching is enabled.                                                                                   | `false`                              |
| `CACHE_TTL`<sup>[1]</sup>                      | How long the data cache is persisted.                                                                                     | `5m`                                 |
| `CACHE_CONTROL_S_MAXAGE`                       | Whether to not to add the `s-maxage` expiration flag. Set to a number for a custom value.                                 | `0`                                  |
| `CACHE_AUTO_PURGE`<sup>[2]</sup>               | Automatically purge the data cache on actions that manipulate the data.                                                   | `false`                              |
| `CACHE_AUTO_PURGE_IGNORE_LIST`<sup>[3]</sup>   | List of collections that prevent cache purging when `CACHE_AUTO_PURGE` is enabled.                                        | `directus_activity,directus_presets` |
| `CACHE_SYSTEM_TTL`<sup>[4]</sup><sup>[5]</sup> | How long `CACHE_SCHEMA` is persisted.                                                                                     | --                                   |
| `CACHE_SCHEMA`<sup>[4]</sup>                   | Whether or not the database schema is cached. One of `false`, `true`                                                      | `true`                               |
| `CACHE_SCHEMA_SYNC_TIMEOUT`                    | Maximum time, in milliseconds, to wait for the schema to finish building. Requests fail if the timeout is exceeded. | `60000`                              |
| `CACHE_SCHEMA_FREEZE_ENABLED`                  | Whether or not to freeze the schema to improve memory efficiency                                                          | false                                |
| `CACHE_NAMESPACE`<sup>[5]</sup>                | How to scope the cache data.                                                                                              | `system-cache`                       |
| `CACHE_STORE`<sup>[5]</sup>                    | Where to store the cache data. Either `memory`, `redis`.                                                                  | `memory`                             |
| `CACHE_STATUS_HEADER`                          | If set, returns the cache status in the configured header. One of `HIT`, `MISS`.                                          | --                                   |
| `CACHE_VALUE_MAX_SIZE`                         | Maximum size of values that will be cached. Accepts number of bytes, or human readable string. Use `false` for no limit   | false                                |
| `CACHE_SKIP_ALLOWED`                           | Whether requests can use the Cache-Control header with `no-store` to skip data caching.                                   | false                                |
| `CACHE_HEALTHCHECK_THRESHOLD`                  | Healthcheck timeout threshold in ms.                                                                                      | `150`                                |

<sup>[1]</sup> `CACHE_TTL` Based on your project's needs, you might be able to aggressively cache your data, only
requiring new data to be fetched every hour or so. This allows you to squeeze the most performance out of your Directus
instance. This can be incredibly useful for applications where you have a lot of (public) read-access and where updates
aren't real-time (for example a website). `CACHE_TTL` uses [`ms`](https://www.npmjs.com/package/ms) to parse the value,
so you configure it using human readable values (like `2 days`, `7 hrs`, `5m`).

<sup>[2]</sup> `CACHE_AUTO_PURGE` allows you to keep the Directus API real-time, while still getting the performance
benefits on quick subsequent reads.

<sup>[3]</sup> The cache has to be manually cleared when requiring to access updated results for collections in
`CACHE_AUTO_PURGE_IGNORE_LIST`.

<sup>[4]</sup> Not affected by the `CACHE_ENABLED` value.

<sup>[5]</sup> `CACHE_STORE` For larger projects, you most likely don't want to rely on local memory for caching.
Instead, you can use the above `CACHE_STORE` environment variable to use `redis` as the cache store.
