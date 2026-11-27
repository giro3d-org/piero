---
template: module
type: builtin
description: Read/write camera position from the URL
---

## Usage

This modules reads and writes the camera position from/to the URL. Useful for sharing the current view with other people.

### Reading the URL

At initialization, if the URL contains camera position information, the module will read it then go
to this camera position.

### Writing the URL

After every camera movement, the module will write the current camera position as URL parameters.
