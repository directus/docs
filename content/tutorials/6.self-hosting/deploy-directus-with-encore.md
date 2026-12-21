---
stableId: f9ed2f79-0ec1-4203-a560-49acfcf9b41c
slug: deploy-directus-with-encore
title: Deploy Directus to AWS or GCP with Encore
technologies:
  - encore
authors:
  - name: Ivan Cernja
    title: Guest Author
description: Run Directus as an Encore service, with its Postgres database, file storage, Redis and secrets declared in code and provisioned both locally and in your own AWS or GCP account.
---

[Encore](https://encore.dev) runs applications locally and deploys them to your own AWS or GCP account, provisioning the infrastructure their code declares. In this tutorial you will run Directus from npm as an Encore service whose entry file declares a Postgres database, a bucket for uploaded files, a Redis instance and two secrets, and hands their connection details to Directus through the environment variables it already reads.

Locally, `encore run` starts Postgres in Docker and keeps uploaded files on your machine. Deployed, Encore provisions a managed database (RDS or Cloud SQL), a bucket (S3 or Cloud Storage) and Redis (ElastiCache or Memorystore) in your cloud account, along with the networking and permissions between them.

::callout{icon="i-lucide-info" title="Adding Directus to an existing Encore app"}
The [`typescript-directus` template](https://github.com/encoredev/examples/tree/main/services/typescript-directus) adds Directus as a service to an Encore app you already have, served under `/directus`.

```bash [Terminal]
encore service new directus -t typescript-directus
```
::

## Before You Start

- Node.js 26 or later, which Directus 12.6 and later require.
- Docker, which runs the local Postgres database.
- The Encore CLI, installed with Homebrew or by following the [installation guide](https://encore.dev/docs/install) for other platforms.

```bash [Terminal]
brew install encoredev/tap/encore
```

Deploying also needs an [Encore account](https://app.encore.dev) on a plan that deploys to your own cloud (Pro or Enterprise), and an AWS or GCP account to connect to it.

## Step 1: Create the project

Create a directory for the project and install Directus with the Encore SDK. The entry file imports `@directus/api` and `@directus/storage` directly, so they are installed as dependencies of their own, pinned to the versions `directus` itself depends on. This tutorial was tested with Directus 12.7.0 and Encore 2.0.6.

```bash [Terminal]
mkdir my-directus && cd my-directus
git init
npm init -y
npm pkg set type=module
npm i --save-exact directus@12.7.0 @directus/api@42.0.0 @directus/storage@13.0.0 @encore.dev/sdk@2.0.6
echo 26 > .nvmrc
```

Encore builds the production image on the Node.js version in `.nvmrc`. Add a `.gitignore` for the installed packages:

```bash [.gitignore]
node_modules
```

## Step 2: Describe the app

Create `encore.app.json` to mark the root of the Encore app, and `encore.gateway.json` for the `api` gateway that receives incoming HTTP requests.

```json [encore.app.json]
{
  "$schema": "https://encore.dev/schemas/app.schema.json"
}
```

```json [encore.gateway.json]
{
  "name": "api"
}
```

Then describe Directus as a service, the unit Encore runs, builds and deploys, in `encore.service.json`. `entry` is the file the production image starts, and `dev.cmd` is the command `encore run` starts it with. Encore bundles the entry file for production, and `bundle.external` keeps the Directus packages out of the bundle as regular `node_modules`, since Directus loads its migrations, extensions and Studio files from disk. The `expose` rule routes every request on the `api` gateway to Directus (`{*rest}` matches any path).

```json [encore.service.json]
{
  "name": "directus",
  "lang": "typescript",
  "entry": "server.ts",
  "dev": { "cmd": ["node", "server.ts"] },
  "build": {
    "bundle": { "external": ["directus", "@directus/api", "@directus/storage"] }
  },
  "api": {
    "specs": [{ "type": "http", "prefix": "/", "name": "directus" }],
    "expose": [{ "gateway": "api", "path": "/{*rest}" }]
  }
}
```

## Step 3: Start Directus from Encore

Create `server.ts`, which declares the infrastructure, sets the [configuration variables](/configuration/general) Directus reads, and then starts Directus in the same process.

```ts [server.ts]
import { spawnSync } from 'node:child_process'
import { appMeta, gateway } from '@encore.dev/sdk/env'
import { secret } from '@encore.dev/sdk/config'
import { Database } from '@encore.dev/sdk/storage/postgres'
import { Database as Redis } from '@encore.dev/sdk/storage/redis'
import { StorageManager } from '@directus/storage'
import { EncoreBucketDriver } from './storage.ts'

// Directus's own migrations manage the schema, so it connects with admin access.
const db = new Database('directus')

// Shared cache, messages and scheduling for when Directus runs as several instances.
const redis = new Redis('directus-cache')

/** The secret Directus signs tokens with: a random string of at least 32 characters. */
const directusSecret = secret('DirectusSecret')

/** The password of the first admin user, created on the first start. */
const adminPassword = secret('DirectusAdminPassword')

const local = appMeta().environment.cloud === 'local'
const env = process.env

// Locally the connection string points at a Unix socket and has no hostname,
// which knex only parses with one in place.
env.DB_CLIENT = 'pg'
env.DB_CONNECTION_STRING = db.admin().connectionString.replace('@/', '@localhost/')

// Locally Directus runs as a single process and keeps its cache in memory.
if (!local) {
  env.REDIS = redis.connectionString
  env.CACHE_ENABLED ||= 'true'
  env.CACHE_STORE ||= 'redis'
  env.CACHE_AUTO_PURGE ||= 'true'
  // Scheduled Flows run once across all instances, not once per instance.
  env.SYNCHRONIZATION_STORE ||= 'redis'
}

// Encore passes the address to listen on as ENCORE_LISTEN_ADDR (host:port).
const addr = env.ENCORE_LISTEN_ADDR
if (addr) {
  env.HOST = addr.slice(0, addr.lastIndexOf(':'))
  env.PORT = addr.slice(addr.lastIndexOf(':') + 1)
}

env.PUBLIC_URL ||= gateway('api').url
env.SECRET ||= directusSecret() || (local ? 'local-development-only-secret-0123456789' : '')
env.ADMIN_EMAIL ||= 'admin@example.com'
env.ADMIN_PASSWORD ||= adminPassword() || (local ? 'directus' : '')
env.STORAGE_LOCATIONS ||= 'encore'

// Install Directus's system tables on the first start and migrate them on
// later ones, creating the first admin user along with them.
const bootstrap = spawnSync(process.execPath, ['node_modules/directus/cli.js', 'bootstrap'], {
  stdio: 'inherit',
})
if (bootstrap.status !== 0) process.exit(bootstrap.status ?? 1)

// Uploaded files go to the Encore bucket instead of the container's disk.
const { _cache } = await import('@directus/api/storage/index')
const storage = new StorageManager()
storage.registerDriver('encore', EncoreBucketDriver as never)
storage.registerLocation('encore', { driver: 'encore', options: {} })
_cache.storage = storage

// Start the API the way the `directus start` command does, in this process so
// the storage location above applies.
process.argv.splice(2, Infinity, 'start')
await import('@directus/api/cli/run.js')
```

`PUBLIC_URL` points at the `api` gateway in every environment, and the first admin user is `admin@example.com`, with its password read from a secret once deployed.

The database, Redis and the listen address always come from Encore, since they are what Encore provisions and routes to. Everything else is a default: setting `PUBLIC_URL`, `SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STORAGE_LOCATIONS` or the cache variables yourself overrides it, and any other [Directus configuration](/configuration/general) you add to the environment applies as usual.

::callout{icon="i-lucide-info" title="Directus internals"}
Directus has no public way to add a storage driver, so `server.ts` registers the `encore` location through `@directus/api`'s internal storage cache. That is why the versions are pinned: check this step when you upgrade Directus.
::

## Step 4: Store files in an Encore bucket

Directus writes uploads through a storage driver. Create `storage.ts` with a driver that reads and writes the objects of an Encore bucket, which `server.ts` registers as the `encore` storage location.

```ts [storage.ts]
import { Readable } from 'node:stream'
import type { ReadableStream } from 'node:stream/web'
import { Bucket } from '@encore.dev/sdk/storage/objects'

const files = new Bucket('directus-files')

type Range = { start?: number; end?: number }

export class EncoreBucketDriver {
  async read(path: string, options?: { range?: Range }) {
    const { start, end } = options?.range ?? {}
    const range =
      start !== undefined || end !== undefined
        ? { offset: start ?? 0, length: end === undefined ? undefined : end - (start ?? 0) + 1 }
        : undefined
    const download = await files.download(path, { range })
    return Readable.fromWeb(download.stream() as ReadableStream)
  }

  async write(path: string, content: Readable, type?: string) {
    await files.uploadStream(path, content, { contentType: type })
  }

  async delete(path: string) {
    await files.remove(path)
  }

  async stat(path: string) {
    const attrs = await files.attrs(path)
    return { size: attrs.size, modified: attrs.lastModified ?? new Date() }
  }

  async exists(path: string) {
    return files.exists(path)
  }

  async copy(src: string, dest: string) {
    const download = await files.download(src)
    await files.uploadStream(dest, download.stream(), { contentType: download.contentType })
  }

  async move(src: string, dest: string) {
    await this.copy(src, dest)
    await files.remove(src)
  }

  async *list(prefix = '') {
    for await (const entry of files.list({ prefix })) yield entry.name
  }
}
```

Directus requests byte ranges with an inclusive `end`, which the driver turns into the offset and length the bucket reads.

## Step 5: Run Directus locally

Start the app from the project's root.

```bash [Terminal]
encore run
```

The first start installs the Directus system tables and creates the admin user. Open the Studio at `http://api.localhost:4000/admin` and log in as `admin@example.com` with the password `directus`. The development dashboard linked in your terminal lists the requests that reach Directus through the gateway.

## Step 6: Deploy to AWS or GCP

Deployments go through the Encore Platform, which builds each pushed Git commit into a container image and provisions the database, bucket and Redis in an AWS or GCP account you connect to it.

Log in, and link the app to the Encore Platform. Linking creates the app there, records its ID in `encore.app.json` and adds an `encore` Git remote.

```bash [Terminal]
encore auth login
encore platform link
```

In the [Encore dashboard](https://app.encore.dev), connect your AWS or GCP account and create an environment named `production` in it, as Encore's [AWS](https://encore.dev/docs/platform/deploy/aws) and [GCP](https://encore.dev/docs/platform/deploy/gcp) guides describe. New apps also come with a `staging` environment on Encore Cloud that deploys every push to `main`: to deploy only to your own cloud, set it to manual deployment under **staging** > **Settings** > **Deployment** before you push.

Deployed environments read the token secret and the admin password from Encore secrets. Set them for `production` with the Encore CLI, which reads each value from stdin:

```bash [Terminal]
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))" | encore secret set --service directus --env production DirectusSecret
encore secret set --service directus --env production DirectusAdminPassword
```

The Encore Platform builds from Git, so commit the project and push it, then deploy the branch to `production`:

```bash [Terminal]
git add -A
git commit -m "Deploy Directus with Encore"
git push encore main
encore deploy new --env production --branch main --wait
```

Once the deployment is live, open `/admin` on the `api` gateway's URL, which the Encore dashboard lists for the environment, and log in as `admin@example.com` with the password you set. Change the admin's email address under **User Directory** afterwards, since the address is only used to create the user on the first start.

## Next Steps

- [Configuration](/configuration/general) lists the variables you can add to the environment, such as email and authentication settings.
- [Encore's documentation](https://encore.dev/docs) covers environments, preview environments for pull requests, and the infrastructure Encore provisions.
