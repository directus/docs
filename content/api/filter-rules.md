---
stableId: baadda49-02b9-4a77-8c45-b5c6e4407721
title: Filter Rules
description: Learn about filter rules in Directus - available operators, filter syntax, relational fields, dynamic variables, logical operators, and functions parameters. Understand how to build complex filters for permissions, validations, and automations.
---

Filters are used in permissions, validations, and automations, as well as throughout the APIs and in extensions. All filters use standard syntax and operators which are described on this page.

## Available Operators

| Operator                           | Description                             |
| ---------------------------------- | --------------------------------------- |
| `_eq` <sup>[1]</sup>               | Equals                                  |
| `_neq` <sup>[1]</sup>              | Doesn't equal                           |
| `_ieq`                             | Equals (case-insensitive)               |
| `_nieq`                            | Doesn't equal (case-insensitive)        |
| `_lt`                              | Less than                               |
| `_lte`                             | Less than or equal to                   |
| `_gt`                              | Greater than                            |
| `_gte`                             | Greater than or equal to                |
| `_in`                              | Is one of                               |
| `_nin`                             | Is not one of                           |
| `_null`                            | Is `null`                               |
| `_nnull`                           | Isn't `null`                            |
| `_contains`                        | Contains                                |
| `_ncontains`                       | Doesn't contain                         |
| `_icontains`                       | Contains (case-insensitive)             |
| `_nicontains`                      | Doesn't contain (case-insensitive)      |
| `_starts_with`                     | Starts with                             |
| `_istarts_with`                    | Starts with (case-insensitive)          |
| `_nstarts_with`                    | Doesn't start with                      |
| `_nistarts_with`                   | Doesn't start with (case-insensitive)   |
| `_ends_with`                       | Ends with                               |
| `_iends_with`                      | Ends with (case-insensitive)            |
| `_nends_with`                      | Doesn't end with                        |
| `_niends_with`                     | Doesn't end with (case-insensitive)     |
| `_between`                         | Is between two values (inclusive)       |
| `_nbetween`                        | Is not between two values (inclusive)   |
| `_empty`                           | Is empty (`null` or falsy)              |
| `_nempty`                          | Isn't empty (`null` or falsy)           |
| `_json` <sup>[5]</sup>             | Compare values inside a JSON document   |
| `_intersects` <sup>[2]</sup>       | Intersects a point                      |
| `_nintersects` <sup>[2]</sup>      | Doesn't intersect a point               |
| `_intersects_bbox` <sup>[2]</sup>  | Intersects a bounding box               |
| `_nintersects_bbox` <sup>[2]</sup> | Doesn't intersect a bounding box        |
| `_regex` <sup>[3]</sup>            | Regular expression (escape backslashes) |
| `_some` <sup>[4]</sup>             | At least one related value is true      |
| `_none` <sup>[4]</sup>             | No related values are true              |

<sup>[1]</sup> Compared value is not strictly typed for numeric values, allowing comparisons between numbers and their string representations.<br>
<sup>[2]</sup> Only available on geometry fields.<br>
<sup>[3]</sup> Only available in validation permissions.<br>
<sup>[4]</sup> Only available on One to Many relationship fields.<br>
<sup>[5]</sup> Only available on JSON fields, see the [JSON Querying Quickstart](/guides/connect/json/quickstart) for usage and examples.

## Filter Syntax

```json
{
  "field": {
    "operator": "value"
  }
}
```

The `field` can exist on the current collection or a relational collection.

The `operator` must be any valid filter operator such as 'equals' or 'contains'.

The `value` can be any fixed static value or one of the provided dynamic variables.

::example

This filter checks the `title` field contains the case-sensitive substring 'Directus':
```json
{
  "title": {
    "_contains": "Directus"
  }
}
```
::

## Relational Fields

You can filter items based on related data by nesting field names in your query. This allows you to query items not just by their own fields, but also by values in related collections.

### Many-to-One

You can filter items with Many-to-One relations by specifying values of their respective fields.

::example

For example, if you have an articles collection with a relational Many-to-One `author` field, you can filter articles based on the author's details—such as their `name`.
```json
{
  "author": {
      "name": {
        "_eq": "Rijk van Zanten"
      }
  }
}
```
::

### Many-to-Many

When using Many-to-Many relationships, a junction table will be created and the filter applies to the junction table itself. For
example, if you have a `books` collection, with a Many-to-Many relationship to authors of each book, the junction collection will
probably be named `books_authors` and have 3 fields : `id`, `books_id` and `authors_id`. To filter specific books
depending on their authors you must go through the junction table and the `authors_id` field :

```json
{
  "authors": {
    "authors_id": {
      "name": {
        "_eq": "Rijk van Zanten"
      }
    }
  }
}
```

### `_some` vs `_none` in One-to-Many and Many-to-Many

The `_some` and `_none` operators filter items based on their related items in a One-to-Many or Many-to-Many field. Place `_some` or `_none` directly under a top-level to-many field (nested paths such as `author.articles._some` are rejected).

The examples below use an `authors` collection with a One-to-Many `articles` field. Each article has a `status` field.

- `_some` matches items where at least one related item meets the condition.
- `_none` matches items where no related item meets the condition. This includes items with no related items at all.

::example
This filter returns authors with at least one published article:

```json
{
  "articles": {
    "_some": {
      "status": {
        "_eq": "published"
      }
    }
  }
}
```

This filter returns authors with no published articles, including authors with no articles:

```json
{
  "articles": {
    "_none": {
      "status": {
        "_eq": "published"
      }
    }
  }
}
```
::

For a Many-to-Many field, go through the junction field inside the operator, for example `{ "categories": { "_some": { "categories_id": { "name": { "_eq": "Recipe" } } } } }`.

#### Filtering Without `_some` or `_none`

You can also filter a One-to-Many or Many-to-Many field without either operator. Directus does not add `_some` for you. Instead, it joins the related items and returns each item where at least one joined row matches. For a positive check like `_eq`, this gives the same result as `_some`.

Keep these distinctions in mind:

- **Negative operators.** `{ "articles": { "status": { "_neq": "published" } } }` returns authors with at least one article that is not published. It does not return "authors with no published articles". Use `_none` with `_eq` for that.
- **Items with no related items.** Without an operator, an author with no articles is joined to a row of `null` values, so `{ "articles": { "status": { "_null": true } } }` matches that author. With `_some`, the same condition only matches authors who have an article with a `null` `status`.
- **Several conditions on the same field.** Without an operator, conditions on `articles` combined with `_and` must all match the same article. Two separate `_some` filters combined with `_and` can each match a different article. To require one article that meets every condition, put `_and` inside a single `_some`.

## Dynamic Variables

| Variable             | Description                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `$CURRENT_USER`      | The primary key of the currently authenticated user.                                             |
| `$CURRENT_ROLE`      | The primary key of the role for the currently authenticated user                                 |
| `$NOW`               | The current timestamp                                                                            |
| `$NOW(<adjustment>)` | The current timestamp plus/minus a given distance, for example `$NOW(-1 year)`, `$NOW(+2 hours)` |

::example{title="Examples"}
  ::tabs
    ::div{class="pr-6"}
    ---
    label: "$CURRENT_USER"
    ---
    ```json
    {
      "owner": {
        "_eq": "$CURRENT_USER"
      }
    }
    ```
    ::

    ::div{class="pr-6"}
    ---
    label: "$NOW"
    ---
    ```json
    {
      "datetime": {
        "_lte": "$NOW"
      }
    }
    ```
    ::
  ::

::example
**Nested user and role variables in permissions**
When configuring permissions, `$CURRENT_USER` and `$CURRENT_ROLE` allow you to specify any related field, such as `$CURRENT_ROLE.name` or `$CURRENT_USER.avatar.filesize`.
::

## Current Item Values

In the filter of some relational interfaces, `{{ field_name }}` inserts a value from the item you are editing. For example, an `addresses` collection has a `country` field and a many-to-one `city` field. Add this filter to the `city` field's interface so you can only pick cities in the selected country:

```json
{
  "country": {
    "_eq": "{{ country }}"
  }
}
```

When you open the `city` field to pick an item, the Data Studio replaces `{{ country }}` with the address's current `country` value before it fetches the list.

### Where Field Values Work

Field values only work in the **Filter** option of these interfaces:

- **Many to One**
- **One to Many**
- **Many to Many**
- **Tree View**
- **File**
- **Image**
- **Files**

The Data Studio fills in current item values in the browser. Standard API requests, permissions, presets, field conditions, and validation rules do not substitute current item fields, so `{{ country }}` stays literal text there. Use [dynamic variables](#dynamic-variables) in those places instead.

### How Values Resolve

- **Unsaved edits count.** Values come from the item's saved data plus edits you have made in the form. Change `country`, then open the `city` field, and the list uses the new value. On a new item, an untouched field default shown in the form is not included until you edit the field or save.
- **Spaces are optional.** `{{country}}` and `{{ country }}` are the same.
- **Values render as text.** On item `5`, `{{ id }}` becomes `"5"`. You can mix text and values, such as `"SKU-{{ id }}"`. When the entire value is `"true"`, `"false"`, `"null"`, or `"NULL"`, Directus converts it to a boolean or `null` when parsing the filter.
- **Empty values become an empty string.** A field that is empty, `null`, or not in the collection resolves to `""`. On a new item, an auto-generated `{{ id }}` stays empty until you save.
- **Related records are not fetched.** Placeholders only read data already in the form. Nested paths work on JSON fields (such as `{{ metadata.region }}`), but a saved many-to-one field only holds the related item's primary key, so `{{ author }}` works while `{{ author.name }}` resolves to `""`. If you edit a related item inline, the field holds an object of pending edits instead, so `{{ author }}` becomes `"[object Object]"` while edited keys on it can resolve.
- **Arrays become comma-separated text.** A CSV or JSON array field such as `tags` resolves to `"news,events"`. Pair it with `_in` or `_nin`, which split the text back into a list: `{ "tag": { "_in": "{{ tags }}" } }`.
- **One-to-many and many-to-many fields are a poor fit.** A many-to-many field holds junction item IDs rather than the related items' IDs. After you edit either kind of field in the form, it holds a set of pending changes instead of a list of IDs.

### Field Values vs. Dynamic Variables

|          | Field values                                  | Dynamic variables                                    |
| -------- | --------------------------------------------- | ---------------------------------------------------- |
| Syntax   | `{{ country }}`                               | `$CURRENT_USER`, `$CURRENT_ROLE`, `$NOW`             |
| Reads    | The item open in the form                     | The current user, their role, or the current time    |
| Works in | The **Filter** option of the interfaces above | Every filter, including permissions and API requests |

Other features also use double curly braces, but they read different data. [Display templates](/guides/data-model/collections) format how an item renders, [Flows](/guides/flows/data-chain) interpolate operation options (including filters) from the data chain, and Insights panels interpolate filters from dashboard variables.

## Logical Operators

You can group multiple rules using the `_and` or `_or` logical operators. Each logical operator holds an array of filter rules. Logical operators can be nested directly inside of each other, but not inside of other filter rules.

```json
{
  "_and": [
    {
      "field": {
        "operator": "value"
      }
    },
    {
      "field": {
        "operator": "value"
      }
    }
  ]
}
```

::example

```json
{
  "_or": [
    {
      "_and": [
        {
          "user_created": {
            "_eq": "$CURRENT_USER"
          }
        },
        {
          "status": {
            "_in": ["published", "draft"]
          }
        }
      ]
    },
    {
      "_and": [
        {
          "user_created": {
            "_neq": "$CURRENT_USER"
          }
        },
        {
          "status": {
            "_in": ["published"]
          }
        }
      ]
    }
  ]
}
```
::

## Functions Parameters

:partial{content="query-functions"}

::example

```js
{
  _and: [
    {
      "year(published_date)": {
        _eq: 1968,
      },
    },
    {
      "month(published_date)": {
        _eq: 4,
      },
    },
  ],
},
```
::

## Follow Syntax

Filters allow you to query relations from collections directly.

For cases where you wish to query an indirect relation, such as `countries` to which `cities` have an M2O relation, you can use the `$FOLLOW(target-collection, relation-field)` syntax.

 This is useful when there is a relation from the target collection to the current collection, but no relation field has been configured in the current collection to the target collection.

::example
There exists both a `cities` and a `countries` collection. `cities` have an M2O relationship with `countries` via the `country_id` field. You can query `countries` via the fields of its related `cities` using the following:

```json
{
  "filter": {
    "name": "Germany",
    "$FOLLOW(cities, country_id)": {
        "name": "Berlin"
    }
  }
}
```
::

## Limits

Filters are bounded so that a single request cannot force an unbounded amount of parsing work. A filter that exceeds one of these limits is rejected with an [`INVALID_QUERY`](/guides/connect/errors) error:

- A filter can contain at most `QUERY_FILTER_MAX_NODES` nodes (default `10000`). Every object, array, and value counts as one node, and the allowance is shared across a whole query, including any filter nested under [`deep`](/guides/connect/query-parameters#deep).
- A filter can nest at most `QUERY_FILTER_MAX_DEPTH` levels deep (default `50`). The array that `_and` and `_or` wrap their operands in is not a level of its own.
- A `$CURRENT_USER`, `$CURRENT_ROLE`, `$CURRENT_ROLES`, or `$CURRENT_POLICIES` path can traverse at most `MAX_RELATIONAL_DEPTH` relations (default `10`), the same limit that applies to the fields you request.

When a dynamic variable such as `$CURRENT_USER` reads a one-to-many or many-to-many field in a permission rule, Directus fetches at most `QUERY_LIMIT_DEFAULT` related items (default `100`). For example, if `$CURRENT_USER.projects` links to 150 projects, a rule using `{ "id": { "_in": "$CURRENT_USER.projects" } }` only matches 100 of them. Raise `QUERY_LIMIT_DEFAULT` if your users can have more related items than that.

See [Security & Limits](/configuration/security-limits#limits--optimizations) to change these values.
