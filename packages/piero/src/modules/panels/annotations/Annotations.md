---
template: module
type: builtin
description: Adds an Annotations panel for managing vector annotations.
---

## Usage

This module adds an Annotations panel to the application that allows users to create, edit, and manage vector annotations on the map.

Users can:

- Create point, line, and polygon annotations
- Edit annotation geometry and properties
- Import and export annotations as GeoJSON files
- Toggle annotation label visibility

## Configuration

This module can be configured in the `modules` section of the configuration, as such:

```json
{
    ...,
    modules: {
        "builtin-panel-annotations": {
            "showexportbutton": true,
            "showimportbutton": true,
            "showcreatepointbutton": true,
            "showcreatelinebutton": true,
            "showcreatepolygonbutton": true,
        }
    }
}
```
