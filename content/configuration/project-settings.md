---
stableId: 06fa5506-4f27-4857-bdbc-3e89af95796c
title: Project Settings
description: Configure the module bar and reporting links for the Data Studio from the project settings page.
---

Project settings apply to every user in the project. To open them, go to the Settings module and select **Settings** from the navigation. You need admin access to change them.

## Module Bar

The module bar is the column of icons on the far left of the Data Studio. The **Modules** section controls which modules appear there, in what order, and which custom links sit alongside them. Directus stores this configuration in the `module_bar` field of `directus_settings`.

By default, the module bar shows the Content, Users, Files, Insights, and Flows modules, a link to the Directus documentation, and the Settings module. The Visual Editor and Deployments modules are listed but disabled. Modules added by extensions appear in the list, disabled, until you enable them.

### Reorder and Toggle Modules

- Drag an item by its :icon{name="material-symbols:drag-handle"} handle to change its position in the module bar.
- Click the checkbox next to a module to show or hide it.
- The Settings module is locked and always shown, so you can't lock yourself out of project settings.

Hiding a module removes its icon from the module bar. It does not change permissions, so users can still reach the module by its URL if their policies allow it.

### Add Custom Links

Custom links let you add shortcuts to the module bar, such as an internal wiki or a frequently used page in the Data Studio.

1. Click **Add Link**.
2. Enter a **Name** and choose an **Icon**. The name appears as a tooltip on hover.
3. Enter a **URL**.
4. Click :icon{name="material-symbols:check"} to save the link.

The URL determines how the link behaves:

- **External links** - A full URL, such as `https://example.com`, opens outside the Data Studio.
- **Internal links** - A path starting with `/`, such as `/content/articles`, navigates within the Data Studio.

Click a custom link in the list to edit it, or click :icon{name="material-symbols:close"} to remove it. Custom links are always shown in the module bar and have no checkbox.

## Reporting

The **Reporting** section sets where the Data Studio sends users when they report a problem or ask for a feature. Use it to point users to your own issue tracker or support desk instead of the Directus repository.

| Field | Controls | Default when empty |
| --- | --- | --- |
| `report_feature_url` | The **Request Feature** link at the bottom of the Settings module navigation. | The Directus roadmap at `https://roadmap.directus.com/`. |
| `report_bug_url` | The **Report Bug** link at the bottom of the Settings module navigation. | A new bug report on the Directus GitHub repository. |
| `report_error_url` | The **Report Error** button on unexpected error dialogs. Only admins see this button. | A new bug report on the Directus GitHub repository. |

### Add Error Details to the Report Error URL

The **Report Error URL** is a template. Insert values from the error and the current session with `{{ }}` so your issue tracker receives the details automatically. For example:

```
https://example.com/support/new?type={{ error.name }}
```

Template values are inserted as plain text without URL encoding, so values containing `&`, `#`, or query strings (such as `error.message` or `route.fullPath`) can break or truncate query parameters.

Click the :icon{name="material-symbols:add-box"} icon in the field to pick from the available values:

- **Error** - `error.name`, `error.message`
- **Navigator** - `navigator.language`, `navigator.userAgent`
- **Route** - `route.fullPath`, `route.hash`, `route.name`, `route.path`, `route.query`
- **User** - `user.id`, `user.first_name`, `user.last_name`, `user.status`, `user.title`, `user.description`, `user.location`
- **Role** - `role.id`, `role.name`

## Next Steps

- Learn how to build your own [modules](/guides/extensions/app-extensions/modules) and add them to the module bar.
- Customize the look of the Data Studio with [theming](/configuration/theming).
