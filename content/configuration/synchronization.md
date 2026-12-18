---
stableId: 54f191c6-0a98-4720-a45a-ec24cff19382
title: Synchronization
description: Configuration around synchronization and Redis.
---

:partial{content="config-env-vars"}

Synchronization in Directus refers to the process of coordinating actions across multiple instances or containers. This is crucial for ensuring consistency and reliability in distributed environments. Directus supports two synchronization stores: `memory` and `redis`. The `memory` store is the default and suitable for single-container deployments, while `redis` is recommended for multi-container deployments to ensure synchronization across all instances.

| Variable                    | Description                         | Default Value   |
| --------------------------- | ----------------------------------- | --------------- |
| `SYNCHRONIZATION_STORE`     | One of `memory`, `redis`.           | `memory`        |
| `SYNCHRONIZATION_NAMESPACE` | How to scope the channels in Redis. | `directus-sync` |

## Redis

Redis is a critical component for Directus in multi-container deployments. It enables features like caching, rate-limiting, and WebSockets to function reliably across all instances of Directus. To use Redis, you can configure the following variables:

| Variable         | Description                                                                                                 | Default Value |
| ---------------- | ----------------------------------------------------------------------------------------------------------- | ------------- |
| `REDIS_ENABLED`  | Whether or not Redis should be used. Defaults to whether or not you have any of the vars below configured.  |               |
| `REDIS`          | Redis connection string. Using this will ignore the other Redis connection parameter environment variables. |               |
| `REDIS_HOST`     | Hostname of the Redis instance.                                                                             |               |
| `REDIS_PORT`     | Port of the Redis instance.                                                                                 |               |
| `REDIS_USERNAME` | Username for the Redis instance.                                                                            |               |
| `REDIS_PASSWORD` | Password for the Redis instance.                                                                            |               |

### Advanced Connection Options

Directus connects to Redis with [ioredis](https://github.com/redis/ioredis). When `REDIS` is unset, Directus converts `REDIS_*` connection options to camelCase and passes them to ioredis (for example, `REDIS_CONNECT_TIMEOUT` becomes `connectTimeout`). Variables ending in `_NAMESPACE` are excluded. See the [ioredis options](https://redis.github.io/ioredis/interfaces/CommonRedisOptions.html) for the full list.

When `REDIS` is set, the connection string takes precedence over separate connection options, so pass options as query parameters on the connection string instead. `REDIS_ENABLED` still controls whether Directus considers Redis available.

For example, to connect to a Redis host that is only reachable over IPv6, set the IP family to `6`:

```ini
# Using separate variables
REDIS_HOST="redis.internal"
REDIS_FAMILY=6

# Or using a connection string
REDIS="redis://redis.internal:6379?family=6"
```

### Redis Namespaces

When running multiple Directus instances against a single Redis server, configure unique namespace values per instance to avoid key collisions.

| Variable                      | Description                            | Default Value       |
| ----------------------------- | -------------------------------------- | ------------------- |
| `REDIS_BUS_NAMESPACE`         | Namespace for the pub/sub message bus. | `directus:bus`      |
| `REDIS_LOCK_NAMESPACE`        | Namespace for distributed locks.       | `directus:lock`     |
| `REDIS_COUNTERS_NAMESPACE`    | Namespace for telemetry counters.      | `directus:counters` |
| `REDIS_PERMISSIONS_NAMESPACE` | Namespace for the permissions cache.   | `permissions`       |
