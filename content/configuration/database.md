---
stableId: 56701b9c-6b92-44f5-8774-782c33b5739d
title: Database
description: Configuration for database connections.
---


:partial{content="config-env-vars"}

| Variable                           | Description                                                                                                                                        | Default Value                 |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `DB_CLIENT`                        | **Required**. What database client to use. One of `pg` or `postgres`, `mysql`, `oracledb`, `mssql`, `sqlite3`, `cockroachdb`.                      |                               |
| `DB_HOST`                          | Database host. Required when using `pg`, `mysql`, `oracledb`, or `mssql`.                                                                          |                               |
| `DB_PORT`                          | Database port. Required when using `pg`, `mysql`, `oracledb`, or `mssql`.                                                                          |                               |
| `DB_DATABASE`                      | Database name. Required when using `pg`, `mysql`, `oracledb`, or `mssql`.                                                                          |                               |
| `DB_USER`                          | Database user. Required when using `pg`, `mysql`, `oracledb`, or `mssql`.                                                                          |                               |
| `DB_PASSWORD`                      | Database user's password. Required when using `pg`, `mysql`, `oracledb`, or `mssql`.                                                               |                               |
| `DB_FILENAME`                      | Where to read/write the SQLite database. Required when using `sqlite3`.                                                                            |                               |
| `DB_CONNECTION_STRING`             | When using `pg`, you can submit a connection string instead of individual properties. Using this will ignore any of the other connection settings. |                               |
| `DB_EXCLUDE_TABLES`                | A comma-separated list of tables for Directus to ignore completely.                                                                                | `spatial_ref_sys,sysdiagrams` |
| `DB_CHARSET` / `DB_CHARSET_NUMBER` | Charset/collation to use in the connection to MySQL<sup>[1](https://dev.mysql.com/doc/refman/8.0/en/charset-mysql.html)</sup>/MariaDB<sup>[2](https://mariadb.com/docs/server/reference/data-types/string-data-types/character-sets/supported-character-sets-and-collations)</sup>.                                                                                        | `UTF8_GENERAL_CI`             |
| `DB_VERSION`                       | Database version, in case you use the PostgreSQL adapter to connect a non-standard database. Not usually required.                                |                               |
| `DB_HEALTHCHECK_THRESHOLD`         | Healthcheck timeout threshold in milliseconds.                                                                                                     | `150`                         |

## Additional Database Variables

All `DB_*` environment variables are passed to the `connection` configuration of a [`Knex` instance](https://knexjs.org/guide/#configuration-options). This means you can extend the `DB_*` environment variables with any values you need to pass to the database instance.

This includes:
- `DB_POOL__` prefixed options which are passed to [`tarn.js`](https://github.com/vincit/tarn.js#usage).
- `DB_SSL__` prefixed options which are passed to the respective database driver. For example, `DB_SSL__CA` which can be used to specify a custom Certificate Authority (CA) certificate for SSL connections. This is required if the database server CA is not part of [Node.js' trust store](https://nodejs.org/api/tls.html).

::callout{icon="i-lucide-info"}
**Note**  
`DB_SSL__CA_FILE` may be preferred to load the CA directly from a file.
::

## Self-Signed Certificates

Managed PostgreSQL and MySQL/MariaDB databases (for example DigitalOcean Managed PostgreSQL) often enforce SSL using their own Certificate Authority (CA). Because that CA is not in Node.js' default trust store, connections can fail with `SELF_SIGNED_CERT_IN_CHAIN`.

To trust the provider CA while still verifying certificates:

1. Download the database CA certificate in PEM format.
2. Configure Directus based on how you connect to the database:
   - **Separate `DB_HOST`, `DB_USER`, and other database variables (PostgreSQL, MySQL/MariaDB):** Set `DB_SSL__CA_FILE` to the absolute path of the PEM file (preferred, since `DB_SSL__CA` requires literal newlines that container environment variables can break), or set `DB_SSL__CA` to the PEM contents.
   - **`DB_CONNECTION_STRING` (PostgreSQL only):** Append `sslrootcert=/absolute/path/to/ca.pem&sslmode=verify-full` to the connection string. When `DB_CONNECTION_STRING` is set, Directus ignores all `DB_SSL__*` variables.
3. Keep certificate verification enabled (`DB_SSL__REJECT_UNAUTHORIZED` unset or `true` when using separate variables).

Alternatively, add the CA to the Node.js trust store for the whole process before Node starts (for example in your shell, Docker `environment:`, or systemd `Environment=`):

```bash
NODE_EXTRA_CA_CERTS="/absolute/path/to/ca.pem"
```

Setting `NODE_EXTRA_CA_CERTS` in Directus' `.env` file has no effect because Node reads it at process startup before Directus loads `.env`. You still need to enable TLS on the database connection (such as `sslmode=verify-full` on `DB_CONNECTION_STRING`), and Node ignores `NODE_EXTRA_CA_CERTS` if the driver receives an explicit `ca` option.

::callout{icon="i-lucide-triangle-alert" color="warning"}
Do not disable TLS certificate verification in production. Setting `DB_SSL__REJECT_UNAUTHORIZED=false` or `sslmode=no-verify` disables verification for the database connection, and setting `NODE_TLS_REJECT_UNAUTHORIZED=0` disables it for the entire Node.js process. Trust the provider CA with `DB_SSL__CA_FILE`, `DB_SSL__CA`, connection-string parameters, or `NODE_EXTRA_CA_CERTS` instead.
::
