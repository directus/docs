---
stableId: 004908fb-ec49-467f-94fd-c4f8e7e69050
title: Pagination
description: Paginate Directus API responses using limit, offset, page, and meta query parameters.
---

Most read endpoints in Directus return paginated results. By default, every request returns up to `100` items. Use `limit` together with either `page` or `offset` to walk through larger result sets, and request `meta` to get total counts for building UI like page numbers or load-more buttons.

## Limit

`limit` sets the maximum number of items returned in a single request. The default is `100`. Pass `-1` to return all items (subject to the `QUERY_LIMIT_MAX` environment variable).

::code-group
```http [REST]
GET /items/posts
	?limit=25
```

```graphql [GraphQL]
query {
	posts(limit: 25) {
		id
	}
}
```

```js [SDK]
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const result = await directus.request(
	readItems('posts', {
		limit: 25,
	})
);
```
::

::callout{icon="material-symbols:warning-outline"}
**Large limits and performance**
Fetching very large result sets can degrade performance or trigger timeouts. The `QUERY_LIMIT_MAX` environment variable caps the maximum allowed value of `limit` and cannot be overridden per request.
::

## Page

Use `page` with `limit` to fetch a specific page of results. The first page is `1`. Returned items are offset by `limit * (page - 1)`.

::code-group
```http [REST]
GET /items/posts
	?limit=25
	&page=3
```

```graphql [GraphQL]
query {
	posts(limit: 25, page: 3) {
		id
	}
}
```

```js [SDK]
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const result = await directus.request(
	readItems('posts', {
		limit: 25,
		page: 3,
	})
);
```
::

## Offset

`offset` skips a fixed number of items. Useful when you need a starting position that isn't aligned to a page boundary, or when you're paginating through a custom window.

::code-group
```http [REST]
GET /items/posts
	?limit=25
	&offset=50
```

```graphql [GraphQL]
query {
	posts(limit: 25, offset: 50) {
		id
	}
}
```

```js [SDK]
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const result = await directus.request(
	readItems('posts', {
		limit: 25,
		offset: 50,
	})
);
```
::

::callout{icon="material-symbols:info-outline"}
**Page or offset, not both**
Use `page` for fixed-size pagination and `offset` for arbitrary starts. If both are sent, `page` takes precedence.
::

## Sort When Paginating

Always pair pagination with an explicit `sort`. Without one, page contents are not guaranteed to be stable across requests. Sort by an indexed, unique-per-row field (typically the primary key or `date_created`) for predictable results.

::code-group
```http [REST]
GET /items/posts
	?limit=25
	&page=2
	&sort=-date_created,id
```

```graphql [GraphQL]
query {
	posts(limit: 25, page: 2, sort: ["-date_created", "id"]) {
		id
	}
}
```

```js [SDK]
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const result = await directus.request(
	readItems('posts', {
		limit: 25,
		page: 2,
		sort: ['-date_created', 'id'],
	})
);
```
::

## Total Counts with Meta

The `meta` parameter returns count information alongside the items, which you'll need to render page numbers, "X of Y" labels, or to know when to stop loading more.

| Value          | Description                                            |
| -------------- | ------------------------------------------------------ |
| `total_count`  | The total number of items in the collection.           |
| `filter_count` | The number of items matching the current filter/search.|
| `*`            | Returns both `total_count` and `filter_count`.         |

::code-group
```http [REST]
GET /items/posts
	?limit=25
	&page=2
	&filter[status][_eq]=published
	&meta=filter_count,total_count
```

```js [SDK]
import { createDirectus, rest, aggregate } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const total = await directus.request(
	aggregate('posts', {
		aggregate: { count: '*' },
	}),
);

const matching = await directus.request(
	aggregate('posts', {
		aggregate: { count: '*' },
		query: { filter: { status: { _eq: 'published' } } },
	}),
);
```
::

GraphQL does not support `meta`, and the SDK unwraps REST responses to return only `data`, so use `aggregate` queries for counts in the SDK. REST responses include a `meta` object alongside `data`:

```json
{
	"data": [ /* ... */ ],
	"meta": {
		"filter_count": 412,
		"total_count": 1879
	}
}
```

::callout{icon="material-symbols:info-outline"}
**GraphQL counts**
GraphQL doesn't accept `meta`. Use the aggregate endpoint to get counts:
```graphql
query {
	posts_aggregated(filter: { status: { _eq: "published" } }) {
		count {
			id
		}
	}
}
```
::

## Total Pages

Calculate the total page count from `filter_count` and your `limit`:

```js
const totalPages = Math.ceil(meta.filter_count / limit);
```

## Nested Pagination

Pagination on related items is set with the [`deep`](/api/query-parameters#deep) parameter. Use `_limit`, `_page`, and `_offset` keyed under each relation.

::code-group
```http [REST]
GET /items/posts
	?fields=id,title,comments.*
	&deep[comments][_limit]=5
	&deep[comments][_sort]=-date_created
```

```js [SDK]
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const result = await directus.request(
	readItems('posts', {
		fields: ['id', 'title', { comments: ['*'] }],
		deep: {
			comments: {
				_limit: 5,
				_sort: '-date_created',
			},
		},
	})
);
```
::

## Walking All Items

To process every item in a collection, page until you've seen all of them. Track progress against `filter_count` and stop when the returned page is empty or you've fetched everything.

```js
import { createDirectus, rest, readItems } from '@directus/sdk';
const directus = createDirectus('https://directus.example.com').with(rest());

const limit = 200;
let page = 1;
const all = [];

while (true) {
	const items = await directus.request(
		readItems('posts', {
			limit,
			page,
			sort: ['id'],
		})
	);

	if (items.length === 0) break;
	all.push(...items);
	if (items.length < limit) break;
	page++;
}
```

::callout{icon="material-symbols:warning-outline"}
**Avoid `limit=-1` for large collections**
`-1` returns the full collection in a single response, which can exhaust memory on the server and the client. Walk pages instead, or run an aggregate query if you only need counts.
::

## Configuration

| Variable              | Default | Description                                                              |
| --------------------- | ------- | ------------------------------------------------------------------------ |
| `QUERY_LIMIT_DEFAULT` | `100`   | The default `limit` applied when none is sent.                           |
| `QUERY_LIMIT_MAX`     | —       | The hard cap on `limit`. Requests above this are rejected. `-1` disables.|
