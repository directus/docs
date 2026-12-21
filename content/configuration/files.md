---
stableId: 0c9b088d-3f66-4afe-84a9-1301af20dbde
title: Files
description: Configuration for storage locations, metadata, upload limits, and transformations.
---

:partial{content="config-env-vars"}

::callout{icon="i-lucide-info"}
For guidance on file-upload permissions, asset access tokens, and blocking internal IPs for file imports, see [Security Best Practices](/guides/security/best-practices#files--assets).
::

By default, Directus stores all uploaded files locally on the file system or can also configure Directus to use external storage services. You can also configure _multiple_ storage adapters at the same time which allows you to choose where files are being uploaded on a file-by-file basis.

In the Data Studio, files will automatically be uploaded to the first configured storage location (in this case `local`). The used storage location is saved under `storage` in the `directus_files` collection.

## Storage Locations

| Variable            | Description                                                                                   | Default Value |
| ------------------- | --------------------------------------------------------------------------------------------- | ------------- |
| `STORAGE_LOCATIONS` | A comma-separated list of storage locations. You can use any names you'd like for these keys. | `local`       |

For each of the storage locations listed, you must provide the following configuration (variable name must be uppercase in these options):

| Variable                                   | Description                                                                          | Default Value |
| ------------------------------------------ | ------------------------------------------------------------------------------------ | ------------- |
| `STORAGE_<LOCATION>_DRIVER`                | Which driver to use, either `local`, `s3`, `gcs`, `azure`, `cloudinary`, `supabase`. |               |
| `STORAGE_<LOCATION>_ROOT`                  | Where to store the files on disk.                                                    | `''`          |
| `STORAGE_<LOCATION>_HEALTHCHECK_THRESHOLD` | Healthcheck timeout threshold in ms.                                                 | `750`         |

Based on your configured drivers, you must also provide additional variables, where `<LOCATION>` is the capitalized name of the item in the `STORAGE_LOCATIONS` value.

### Local (`local`)

| Variable                  | Description                       | Default Value |
| ------------------------- | --------------------------------- | ------------- |
| `STORAGE_<LOCATION>_ROOT` | Where to store the files on disk. |               |

### S3 (`s3`)

| Variable                                               | Description                       | Default Value      |
| ------------------------------------------------------ | --------------------------------- | ------------------ |
| `STORAGE_<LOCATION>_KEY`                               | User key.                         |                    |
| `STORAGE_<LOCATION>_SECRET`                            | User secret.                      |                    |
| `STORAGE_<LOCATION>_BUCKET`                            | S3 bucket.                        |                    |
| `STORAGE_<LOCATION>_REGION`                            | S3 region.                        |                    |
| `STORAGE_<LOCATION>_ENDPOINT`<sup>[1]</sup>            | S3 endpoint.                      | `s3.amazonaws.com` |
| `STORAGE_<LOCATION>_ACL`                               | S3 ACL.                           |                    |
| `STORAGE_<LOCATION>_SERVER_SIDE_ENCRYPTION`            | S3 server side encryption.        |                    |
| `STORAGE_<LOCATION>_SERVER_SIDE_ENCRYPTION_KMS_KEY_ID` | S3 server side encryption kms id. |                    |
| `STORAGE_<LOCATION>_FORCE_PATH_STYLE`                  | S3 force path style.              | false              |
| `STORAGE_<LOCATION>_CONNECTION_TIMEOUT`                | S3 connection timeout (ms). Includes the [proxy](#proxy) handshake. | 5000               |
| `STORAGE_<LOCATION>_SOCKET_TIMEOUT`                    | S3 socket timeout (ms).           | 120000             |
| `STORAGE_<LOCATION>_MAX_SOCKETS`                       | S3 max sockets.                   | 500                |
| `STORAGE_<LOCATION>_KEEP_ALIVE`                        | S3 keep alive.                    | true               |

<sup>[1]</sup> When overriding this variable for S3, make sure to add your bucket's region in the endpoint: `s3.{region}.amazonaws.com`.

#### Proxy

The S3 driver sends its requests through the proxy set in the `HTTP_PROXY` and `HTTPS_PROXY` environment variables. HTTPS requests use `HTTP_PROXY` when `HTTPS_PROXY` is not set. To reach S3 directly while a proxy is configured, add the S3 host to `NO_PROXY`.

These variables are read from the process environment only. Directus does not read them from a `.env` or config file.

`STORAGE_<LOCATION>_CONNECTION_TIMEOUT` also covers the proxy handshake. Raise it if your proxy is slow to connect.

### Google Cloud Storage (`gcs`)

| Variable                                       | Description                                                                     | Default Value |
| ---------------------------------------------- | ------------------------------------------------------------------------------- | ------------- |
| `STORAGE_<LOCATION>_KEY_FILENAME`              | Path to a service account key file on disk.                                     |               |
| `STORAGE_<LOCATION>_CREDENTIALS`<sup>[1]</sup> | Service account JSON credentials provided inline. Must be prefixed with`json:`. |               |
| `STORAGE_<LOCATION>_BUCKET`                    | Google Cloud Storage bucket.                                                    |               |

<sup>[1]</sup> Use this when a key file is unavailable or impractical, such as on platforms that inject secrets through environment variables. The value must contain the full service account JSON and be prefixed with `json:` so Directus parses it as an object rather than a string. See [Environment Syntax Prefix](/configuration/intro#environment-syntax-prefix) for details.

```env
STORAGE_GCS_CREDENTIALS="json:{\"type\":\"service_account\",\"project_id\":\"...\",\"private_key\":\"...\",\"client_email\":\"...\"}"
```

`STORAGE_<LOCATION>_KEY_FILENAME` and `STORAGE_<LOCATION>_CREDENTIALS` are mutually exclusive. Configure only one.

### Azure (`azure`)

| Variable                            | Description                 | Default Value                                  |
| ----------------------------------- | --------------------------- | ---------------------------------------------- |
| `STORAGE_<LOCATION>_CONTAINER_NAME` | Azure Storage container.    |                                                |
| `STORAGE_<LOCATION>_ACCOUNT_NAME`   | Azure Storage account name. |                                                |
| `STORAGE_<LOCATION>_ACCOUNT_KEY`    | Azure Storage key.          |                                                |
| `STORAGE_<LOCATION>_ENDPOINT`       | Azure URL.                  | `https://{ACCOUNT_NAME}.blob.core.windows.net` |

### Cloudinary (`cloudinary`)

| Variable                         | Description                                                         | Default Value |
| -------------------------------- | ------------------------------------------------------------------- | ------------- |
| `STORAGE_<LOCATION>_CLOUD_NAME`  | Cloudinary cloud name.                                              |               |
| `STORAGE_<LOCATION>_API_KEY`     | Cloudinary API key.                                                 |               |
| `STORAGE_<LOCATION>_API_SECRET`  | Cloudinary API secret.                                              |               |
| `STORAGE_<LOCATION>_ACCESS_MODE` | Default access mode for the file. One of `public`, `authenticated`. |               |

Cloudinary is supported only as a storage driver. Changes made on Cloudinary are not synced back to Directus, and Directus won't rely on Cloudinary's asset transformations in the `/assets` endpoint.

### Supabase (`supabase`)

| Variable                          | Description                 | Default Value |
| --------------------------------- | --------------------------- | ------------- |
| `STORAGE_<LOCATION>_SERVICE_ROLE` | The admin service role JWT. |               |
| `STORAGE_<LOCATION>_BUCKET`       | Storage bucket.             |               |
| `STORAGE_<LOCATION>_PROJECT_ID`   | Project ID.                 |               |
| `STORAGE_<LOCATION>_ENDPOINT`     | Optional custom endpoint.   |               |

## Metadata

When uploading an image, Directus persists the `description`, `title`, and `tags` from available Exif metadata. For security purposes, collection of additional metadata must be configured:

| Variable                   | Description                                                                                           | Default Value                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `FILE_METADATA_ALLOW_LIST` | A comma-separated list of metadata keys to collect during file upload. Use `*` for all<sup>[1]</sup>. | ifd0.Make,ifd0.Model,exif.FNumber,exif.ExposureTime,exif.FocalLength,exif.ISOSpeedRatings |

<sup>[1]</sup>: Extracting all metadata might cause memory issues when the file has an unusually large set of metadata

## Upload Limits

| Variable                       | Description                                                                                         | Default Value |
| ------------------------------ | --------------------------------------------------------------------------------------------------- | ------------- |
| `FILES_MAX_UPLOAD_SIZE`        | Maximum file upload size allowed. For example `10mb`, `1gb`, `10kb`.                                |               |
| `FILES_MAX_UPLOAD_CONCURRENCY` | Maximum files uploaded concurrently from the studio. Remaining files are sent in a sequential batch |               |
| `FILES_MIME_TYPE_ALLOW_LIST`   | Allow list of mime types that are allowed to be uploaded. Supports `glob` syntax.                   | `*/*`         |

## Chunked Uploads

Large files can be uploaded in chunks to improve reliability and efficiency, especially in scenarios with network instability or limited bandwidth. This is implemented using the [TUS protocol](https://tus.io/).

| Variable                | Description                                                        | Default Value |
| ----------------------- | ------------------------------------------------------------------ | ------------- |
| `TUS_ENABLED`           | Whether or not to enable the chunked uploads.                      | `false`       |
| `TUS_CHUNK_SIZE`        | The size of each file chunks. For example `10mb`, `1gb`, `10kb`.   | `10mb`        |
| `TUS_UPLOAD_EXPIRATION` | The expiry duration for uncompleted files with no upload activity. | `10m`         |
| `TUS_CLEANUP_SCHEDULE`  | Cron schedule to clean up the expired uncompleted uploads.         | `0 * * * *`   |

::callout{icon="i-lucide-info"}

This feature requires the `PUBLIC_URL` to be set correctly to [where your API is publicly accessible](https://directus.com/docs/configuration/general).

::

::callout{icon="i-lucide-triangle-alert" color="warning"}

**Chunked Upload Restrictions**<br/>

Some storage drivers have specific chunk size restrictions. The `TUS_CHUNK_SIZE` must meet the relevant restrictions for
the storage driver(s) being used.

| Storage Driver              | `TUS_CHUNK_SIZE` Restriction                                                     |
| --------------------------- | -------------------------------------------------------------------------------- |
| `storage-driver-gcs`        | Must be a power of 2 with a minimum of `256kb` (e.g. `256kb`, `512kb`, `1024kb`) |
| `storage-driver-azure`      | Must not be larger than `100mb`                                                  |
| `storage-driver-cloudinary` | Must not be smaller than `5mb`                                                   |

::

::callout{icon="i-lucide-info"}
**Cross-Origin File ID Access**

The final TUS upload response returns the created file's ID in the `Directus-File-Id` header. When uploading from a browser on a different origin than Directus, add `Directus-File-Id` to [`CORS_EXPOSED_HEADERS`](/configuration/security-limits#cors) alongside the default `Content-Range` header so client code can read it:

```env
CORS_EXPOSED_HEADERS="Content-Range,Directus-File-Id"
```

`CORS_EXPOSED_HEADERS` applies across all CORS responses and exposes those headers to any origin allowed by `CORS_ORIGIN`. Keep `CORS_ORIGIN` restricted to trusted origins.
::

## Assets

| Variable                                      | Description                                                                                                                          | Default Value |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| `ASSETS_CACHE_TTL`                            | How long assets will be cached for in the browser. Sets the `max-age` value of the `Cache-Control` header.                           | `30d`         |
| `ASSETS_CACHE_REVALIDATE`                     | When enabled, sets `Cache-Control: max-age=0, must-revalidate` to force CDNs to revalidate assets on every request.                  | `false`       |
| `ASSETS_TRANSFORM_MAX_CONCURRENT`             | How many file transformations can be done simultaneously.                                                                            | `25`          |
| `ASSETS_TRANSFORM_IMAGE_MAX_DIMENSION`        | The max pixel dimensions size (width/height) that is allowed to be transformed.                                                      | `6000`        |
| `ASSETS_TRANSFORM_IMAGE_MAX_OUTPUT_DIMENSION` | The max pixel dimensions size (width/height) that a transformation is allowed to output.                                             | `6000`        |
| `ASSETS_TRANSFORM_TIMEOUT`                    | Max time spent trying to transform an asset.                                                                                         | `7500ms`      |
| `ASSETS_TRANSFORM_MAX_OPERATIONS`             | The max number of transform operations that is allowed to be processed (excludes saved presets).                                     | `5`           |
| `ASSETS_INVALID_IMAGE_SENSITIVITY_LEVEL`      | Level of sensitivity to invalid images. See the [`sharp.failOn`](https://sharp.pixelplumbing.com/api-constructor#parameters) option. | `warning`     |

::callout{icon="material-symbols:info-outline"}

When enabling `ASSETS_CACHE_REVALIDATE`, CDNs will revalidate assets on every request instead of serving them straight from their cache. This means one lightweight round-trip to Directus per request, which has a small performance impact compared to the default `max-age` behavior. On an existing Directus instance, the initial CDN cache must also be cleared before revalidation can take effect, as assets already cached will continue to be served with the previous `max-age` rules until they expire.

::

::callout{icon="i-lucide-triangle-alert" color="warning"}
**Transformations and resource usage**

Image transformations can be heavy on memory usage. If you're using a system with 1GB or less available memory, we recommend lowering the allowed concurrent transformations to prevent you from overflowing your server.

Two variables bound the pixel dimensions of a transformation:

- `ASSETS_TRANSFORM_IMAGE_MAX_DIMENSION` limits the source image. A request to transform a larger image is rejected.
- `ASSETS_TRANSFORM_IMAGE_MAX_OUTPUT_DIMENSION` limits what a transformation is allowed to produce. A transformation projecting a larger width or height is rejected with an [`ILLEGAL_ASSET_TRANSFORMATION`](/guides/connect/errors) error.

The output limit applies at every step of a transformation, not only to the final dimensions. A transformation that scales an image up to 10000px and then back down to 2000px is still rejected, because each step is fully applied before the next one runs. Operations that leave the dimensions unchanged, such as `blur`, are checked too, because they still run against the full image and consume CPU.

A single 6000x6000 result holds up to 144MB in memory before it is encoded, and 25 of those at the default `ASSETS_TRANSFORM_MAX_CONCURRENT` add up to 3.6GB. Lower `ASSETS_TRANSFORM_IMAGE_MAX_OUTPUT_DIMENSION` if you want transformed output bounded more tightly than the images you accept.

See [Transform Files](/guides/files/transform) for the parameters and presets that these limits apply to.

::

## Imports

| Variable                  | Description                                                                                                          | Default Value            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `IMPORT_EXPORT_NAMESPACE` | Redis namespace for storing import/export information.                                                               | `directus:import-export` |
| `IMPORT_TIMEOUT`          | Allowed duration for importing files. Shared across receiving the upload and parsing it.                             | `1h`                     |
| `IMPORT_MAX_CONCURRENCY`  | Maximum simultaneous imports.                                                                                        | `20`                     |
| `IMPORT_MAX_FILE_SIZE`    | Maximum size of an uploaded import file. See [Security & Limits](/configuration/security-limits).                     | `50mb`                   |
