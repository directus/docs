---
stableId: 2627d8eb-784f-4197-8d66-f180347d1b4d
title: Query Parameters
description: Learn about Directus query parameters - fields, filter, search, sort, limit, offset, page, aggregate, groupBy, deep, alias, export, version, versionRaw, backlink, and meta. Understand how to customize your API requests and retrieve specific data from your collections.
---

Most Directus API endpoints can use global query parameters to alter the data that is returned.

## Fields

Specify which fields are returned. This parameter also supports dot notation to request nested relational fields, and wildcards (\*) to include all fields at a specific depth.

<!-- TODO: Write equivalent GraphQL example -->

::code-group

```http [REST]
GET /items/posts
	?fields=first_name,last_name,avatar.description
```

```graphql [GraphQL]
Use native GraphQL queries.
```

```json [SDK]
{
  "fields": ["first_name", "last_name", { "avatar": ["description"] }]
}
```

::

::callout{icon="i-lucide-info"}
**Examples**  
| Value | Description |
| ---------------------- | ------------------------------------------------------------------ |
| `first_name,last_name` | Return only the `first_name` and `last_name` fields. |
| `title,author.name` | Return `title` and the related `author` item's `name` field. |
| `*` | Return all fields. |
| `*.*` | Return all fields and all immediately related fields. |
| `*,images.*` | Return all fields and all fields within the `images` relationship. |
::

::callout{icon="i-lucide-info"}
**Wildcards and performance**
While wildcards are very useful, we recommend only requesting specific fields in production. By only requesting the fields you need, you can speed up the request, and reduce the overall output size.
::

### Many to Any Fields

Many to Any (M2A) fields link a parent collection to items across multiple collections through a junction collection. By default, each row in the junction collection stores two fields: `collection` (the name of the related collection) and `item` (the primary key of the related item). If your junction uses custom field names, substitute them for `item` and `collection` in the examples below.

Because each related collection has different fields, scope the `item` field to a specific collection with a colon (`:`):

`?fields=<m2a-field>.item:<collection>.<field>`

- `<m2a-field>` is the M2A alias field on the parent collection.
- `item` is the junction field that references the related item.
- `:<collection>` scopes `item` to one of the related collections.
- `<field>` is the field to return from that collection.

Include `<m2a-field>.collection` (for example, `sections.collection`) in `fields` if you also want the response to identify which collection each related item belongs to.

::callout{icon="i-lucide-info"}
**Example**  
In an `posts` collection there is a Many to Any field called `sections` that points to `headings`, `paragraphs`, and `videos`. Different fields should be fetched from each related collection.
::

::code-group

```http [REST]
GET /items/posts
?fields[]=title
&fields[]=sections.item:headings.title
&fields[]=sections.item:headings.level
&fields[]=sections.item:paragraphs.body
&fields[]=sections.item:videos.source
```

```graphql [GraphQL]
# Use can use native GraphQL Union types.

query {
  posts {
    sections {
      item {
        ... on headings {
          title
          level
        }
        ... on paragraphs {
          body
        }
        ... on videos {
          source
        }
      }
    }
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    fields: [
      "title",
      {
        sections: [
          {
            item: {
              headings: ["title", "level"],
              paragraphs: ["body"],
              videos: ["source"],
            },
          },
        ],
      },
    ],
  }),
);
```

::

## Filter

Specify which items are returned based on the result of a [filter rule](/guides/connect/filter-rules).

::code-group

```http [REST]
// There are two available syntax:

GET /items/posts
	?filter[title][_eq]=Hello

GET /items/posts
	?filter={ "title": { "_eq": "Hello" }}
```

```graphql [GraphQL]
query {
  posts(filter: { title: { _eq: "Hello" } }) {
    id
  }
}

# Attribute names in GraphQL cannot contain the `:` character. If you are filtering Many to Any fields, you will need to replace it with a double underscore.
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    filter: {
      title: {
        _eq: "Hello",
      },
    },
  }),
);
```

::

## Search

Search on all string and text type fields within a collection. It's an easy way to search for an item without creating complex field filters – though it is far less optimized. Related item fields are not included.

::code-group

```http [REST]
GET /items/posts
	?search=Directus
```

```graphql [GraphQL]
query {
  posts(search: "Directus") {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    search: "Directus",
  }),
);
```

::

## Sort

:video-embed{video-id="74a53f16-9a2b-42de-bca2-5de319565462"}

What fields to sort results by. Sorting defaults to ascending, but appending a `-` will reverse this. Fields are prioritized by the order in the parameter. The dot notation is used to sort with values of related fields.

::code-group

```http [REST]
GET /items/posts
	?sort=sort,-date_created,author.name
```

```graphql [GraphQL]
query {
  posts(sort: ["sort", "-date_created", "author.name"]) {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    sort: ["sort", "-date_created", "author.name"],
  }),
);
```

::

## Limit

Set the maximum number of items that will be returned. The default limit is set to `100`. `-1` will return all items.

::code-group

```http [REST]
GET /items/posts
	?limit=50
```

```graphql [GraphQL]
query {
  posts(limit: 50) {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    limit: 50,
  }),
);
```

::

::callout{icon="i-lucide-info"}
**Large limits and performance**  
Depending on the size of your collection, fetching the maximum amount of items may result in degraded performance or timeouts.

The maximum number of items that can be requested on the API can be configured using the `QUERY_LIMIT_MAX` environment variable. This cannot be overridden by changing the value of `limit`.
::

## Offset

Skip the specified number of items in the response. This parameter can be used for pagination.

::code-group

```http [REST]
GET /items/posts
	?offset=100
```

```graphql [GraphQL]
query {
  posts(offset: 100) {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    offset: 100,
  }),
);
```

::

## Page

An alternative to `offset`. Returned values are the value of `limit` multiplied by `page`. The first page is `1`.

::code-group

```http [REST]
GET /items/posts
	?page=2
```

```graphql [GraphQL]
query {
  posts(page: 2) {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    page: 2,
  }),
);
```

::

## Aggregate

Aggregate functions allow you to perform calculations on a set of values, returning a single result.

| Function        | Description                                                   |
| --------------- | ------------------------------------------------------------- |
| `count`         | Counts how many items there are                               |
| `countDistinct` | Counts how many unique items there are                        |
| `sum`           | Adds together the values in the given field                   |
| `sumDistinct`   | Adds together the unique values in the given field            |
| `avg`           | Get the average value of the given field                      |
| `avgDistinct`   | Get the average value of the unique values in the given field |
| `min`           | Return the lowest value in the field                          |
| `max`           | Return the highest value in the field                         |
| `countAll`      | Equivalent to `?aggregate[count]=*` (GraphQL only)            |

::code-group

```http [REST]
GET /items/posts
	?aggregate[count]=*
```

```graphql [GraphQL]
query {
  posts_aggregated {
    countAll
  }
}
```

```js [SDK]
import { createDirectus, rest, aggregate } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  aggregate("posts", {
    aggregate: { count: "*" },
  }),
);
```

::

## GroupBy

Grouping allows for running aggregate functions based on a shared value, rather than the entire dataset.

You can group by multiple fields simultaneously. Combined with the functions, this allows for aggregate reporting per year-month-date.

::code-group

```http [REST]
GET /items/posts
  ?aggregate[count]=views,comments
  &groupBy[]=author
  &groupBy[]=year(publish_date)
```

```graphql [GraphQL]
query {
  posts_aggregated(groupBy: ["author", "year(publish_date)"]) {
    group
    count {
      views
      comments
    }
  }
}
```

```js [SDK]
import { createDirectus, rest, aggregate } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  aggregate("posts", {
    aggregate: {
      count: ["views", "comments"],
    },
    groupBy: ["author", "year(publish_date)"],
  }),
);
```

::

### Sort by Aggregated Values

To sort grouped results by an aggregated value, pass the function and field name to `sort` as `function.field`. Prefix it with `-` to sort in descending order. The aggregate must also be requested in the same query.

This example returns authors ordered by how many posts they have written, most first:

::code-group

```http [REST]
GET /items/posts
  ?aggregate[count]=id
  &groupBy[]=author
  &sort=-count.id
```

```graphql [GraphQL]
query {
  posts_aggregated(groupBy: ["author"], sort: ["-count.id"]) {
    group
    count {
      id
    }
  }
}
```

```js [SDK]
import { createDirectus, rest, aggregate } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  aggregate("posts", {
    aggregate: { count: "id" },
    groupBy: ["author"],
    query: { sort: ["-count.id"] },
  }),
);
```

::

When you use `aggregate[count]=*`, sort by `count` without a field name.

## Deep

Deep allows you to set any of the other query parameters (except for [Fields](#fields) and [Deep](#deep) itself) on a nested relational dataset.

The nested query parameters are to be prefixed with an underscore.

::code-group

```http [REST]
// There are two available syntax:

GET /items/posts
	?deep[translations][_filter][languages_code][_eq]=en-US

GET /items/posts
	?deep={ "translations": { "_filter": { "languages_code": { "_eq": "en-US" }}}}
```

```graphql [GraphQL]
# Natively supported by GraphQL.
query {
  posts {
    translations(filter: { languages_code: { code: { _eq: "en-US" } } }) {
      id
    }
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    deep: {
      translations: {
        _filter: {
          languages_code: {
            _eq: "en-US",
          },
        },
      },
    },
  }),
);
```

::

::callout{icon="i-lucide-info"}
**Example**  
Only get 3 related posts, with only the top rated comment nested:

```json
{
  "deep": {
    "related_posts": {
      "_limit": 3,
      "comments": {
        "_sort": "rating",
        "_limit": 1
      }
    }
  }
}
```

::

## Alias

Rename fields for this request, and fetch the same nested data set multiple times using different filters.

::code-group

```http [REST]
GET /items/posts
	?alias[all_translations]=translations
	&alias[dutch_translations]=translations
	&deep[dutch_translations][_filter][code][_eq]=nl-NL
```

```graphql [GraphQL]
# Natively supported by GraphQL.
query {
  posts {
    dutch_translations: translations(filter: { code: { _eq: "nl-NL" } }) {
      id
    }

    all_translations: translations {
      id
    }
  }
}
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com")
  .with(staticToken())
  .with(rest());

const result = await directus.request(
  readItems("posts", {
    alias: {
      all_translations: "translations",
      dutch_translations: "translations",
    },
    deep: {
      dutch_translations: {
        _filter: {
          code: {
            _eq: "nl-NL",
          },
        },
      },
    },
  }),
);
```

::

::callout{icon="i-lucide-info"}
**Aliases in combination with other features**  
Aliases support being used in combination with:

1. functions, e.g. `alias[release_year]=year(released)`{lang="http"}
2. in the deep query parameter, e.g. `deep[author][_alias][birthyear]=year(birthday)`{lang="http"}

Note that it is not possible to use aliases on relational fields e.g. `alias[author_name]=author.name`{lang="http"} and not possible to have `.` in the alias name itself e.g. `alias[not.possible]=field`{lang="http"}.
::

## Export

Saves the API response to a file. Valid values are `csv`, `json`, `xml`, `yaml`.

::code-group

```http [REST]
GET /items/posts
	?export=csv
```

::

## Version

Queries a version of a record by version key when [content versioning](/guides/content/content-versioning) is enabled on a collection.

::callout{icon="i-lucide-info"}
**Reserved version keys**
The keys `published` and `draft` are reserved. Use `published` (or `main` for backward compatibility) to explicitly fetch the published base item. Use `draft` to fetch the global draft version.
::

::code-group

```http [REST]
// Both item lists and single items are supported:

GET /items/posts
	?version=v1

GET /items/posts/1
	?version=v1
```

```graphql [GraphQL]
# Only supported on single item and singleton reads, not collection-level queries.
query {
  posts_by_id(id: 1, version: "v1") {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItem, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    version: "v1",
  }),
);

const item = await directus.request(
  readItem("posts", 1, {
    version: "v1",
  }),
);
```

::

### Version Meta

Versioned items include an additional `$meta` field in the response. It contains `version_id`, which is the `id` of the record in `directus_versions`, not its `key`. When a version has no saved changes or could not be applied to the item, `$meta` also contains `delta`, plus an `error` object in the failure case.

### Item-less Drafts

[Item-less drafts](/guides/content/content-versioning#creating-new-items-as-drafts) appear in a list response with a `null` primary key, as the item does not exist in the collection yet. Likewise, any relational records created as part of the draft version also have `null` values.

To read related records that already existed, request nested fields, for example `&fields=*,tags.*.*`{lang="http"}.

## VersionRaw

Specifies to return relational delta changes as a [detailed output](/guides/connect/relations#creating-updating-deleting) on a version record. Applies only to single item retrieval.

::code-group

```http [REST]
GET /items/posts/1
	?version=v1
	&versionRaw=true
```

```graphql [GraphQL]
query {
  posts_by_version(id: 1, version: "v1") {
    id
  }
}
```

```js [SDK]
import { createDirectus, rest, readItem } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItem("posts", 1, {
    version: "v1",
    versionRaw: true,
  }),
);
```

::

## Functions

:partial{content="query-functions"}

::code-group

```http [REST]
GET /items/posts
	?filter[year(date_published)][_eq]=1968
```

```graphql [GraphQL]
query {
  posts(filter: { date_published_func: { year: { _eq: 1968 } } }) {
    id
  }
}

# Due to GraphQL name limitations, append `_func` at the end of the field name and use the function name as the nested field.
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    filter: {
      "year(date_published)": {
        _eq: 1968,
      },
    },
  }),
);
```

::

### The JSON Function

Extract a specific value from a JSON field and return it as a separate field in the response. See [Using the `json(field, path)` function](/guides/connect/json/quickstart#using-the-json-function) for full path syntax and examples.

This function cannot be used in `filter`. To filter on JSON values, use the [`_json` filter operator](/guides/connect/json/quickstart#filtering-with-_json) instead.

## Backlink

When backlink is set to `false`, the API will exclude reverse relations during `*.*` wildcard field expansion to prevent circular references and reduce duplicate data in responses.

The backlink parameter defaults to `true`, so you need to explicitly set it to `false` to enable the filtering behavior.

::callout{icon="i-lucide-info"}
**Wildcard Only**<br/>
The backlink parameter only affects `*.*` wildcard field expansion. Explicitly specified field names are not filtered.
For example: `fields=author.articles` will still include the reverse relation even when `backlink=false`.
::

::code-group

```http [REST]
GET /items/posts
	?fields=*.*.*
    &backlink=false
```

```js [SDK]
import { createDirectus, rest, readItems } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const result = await directus.request(
  readItems("posts", {
    backlink: false,
  }),
);
```

::

::callout{icon="i-lucide-info"}
**Example**  
Red lines mark the response when backlink is set to `true` while green marks when backlinks is set to `false`.
The articles collection consists of a many-to-one relation to Users called `author` and a many-to-many relation to Tags called `tags`.

<br/>

`GET /items/articles?fields=*.*.*&backlink=`{lang="http"}
<UBadge color="error" variant="soft">true</UBadge> \/
<UBadge color="success" variant="soft">false</UBadge>

```json
{
  "data": [
    {
      "id": 1,
      "title": "My first Article",
      "author": {
        "id": 2,
        "name": "Nils",
        "articles": [
          { // [!code --]
            "id": 1, // [!code --]
            "title": "My first Article", // [!code --]
            "author": { // [!code --]
              "id": 2, // [!code --]
              "name": "Nils", // [!code --]
              "articles": [1] // [!code --]
            }, // [!code --]
            "tags": [ // [!code --]
              { // [!code --]
                "id": 3, // [!code --]
                "articles_id": 1, // [!code --]
                "tags_id": 4 // [!code --]
              } // [!code --]
            ] // [!code --]
          } // [!code --]
          1 // [!code ++]
        ]
      },
      "tags": [
        {
          "id": 3,
          "articles_id": { // [!code --]
            "id": 1, // [!code --]
            "title": "My first Article", // [!code --]
            "author": { // [!code --]
              "id": 2, // [!code --]
              "name": "Nils", // [!code --]
              "articles": [1] // [!code --]
            },  // [!code --]
            "tags": [ // [!code --]
              { // [!code --]
                "id": 3, // [!code --]
                "articles_id": 1, // [!code --]
                "tags_id": 4 // [!code --]
              } // [!code --]
            ] // [!code --]
          }, // [!code --]
          "articles_id": 1, // [!code ++]
          "tags_id": {
            "id": 4,
            "tag": "Tag1",
            "articles": [
              { // [!code --]
                "id": 3, // [!code --]
                "articles_id": 1, // [!code --]
                "tags_id": 4 // [!code --]
              } // [!code --]
              3 // [!code ++]
            ]
          }
        }
      ]
    }
  ]
}
```

::

## Meta

Returns metadata about the result set alongside the requested data. Accepts `total_count`, `filter_count`, a comma-separated combination of the two, or `*` for both.

| Value          | Description                                                         |
| -------------- | ------------------------------------------------------------------- |
| `total_count`  | Total number of items in the collection, ignoring filter and search |
| `filter_count` | Number of items matching the current filter and search              |

Both counts respect the permissions of the current user.

GraphQL does not support `meta`, and the SDK returns only `data` from REST responses. To get the same counts, run an aggregate query. Leave out `filter` and `search` for the equivalent of `total_count`, or pass the same `filter` and `search` as your items query for the equivalent of `filter_count`.

::code-group

```http [REST]
GET /items/posts
	?meta=total_count,filter_count
```

```graphql [GraphQL]
query {
  total: posts_aggregated {
    countAll
  }
  matching: posts_aggregated(filter: { status: { _eq: "published" } }) {
    countAll
  }
}
```

```js [SDK]
import { createDirectus, rest, aggregate } from "@directus/sdk";
const directus = createDirectus("https://directus.example.com").with(rest());

const total = await directus.request(
  aggregate("posts", {
    aggregate: { count: "*" },
  }),
);

const matching = await directus.request(
  aggregate("posts", {
    aggregate: { count: "*" },
    query: { filter: { status: { _eq: "published" } } },
  }),
);
```

::
