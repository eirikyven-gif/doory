# ArtCraft web build

Run `npm ci` and `npm run build:artcraft` in `frontend/` with Node.js 22.
Deploy `dist-artcraft/` with the ArtCraft package. The editor frame loads assets
from `/artcraft/apps/doory/` and the ArtCraft host opens at `/artcraft/doory/`.
The host provides the ArtCraft session, file picker and revision checks.

The build uses the guest adapter and IndexedDB. It includes four starter
templates, Inter, Nunito and Fraunces (SIL OFL 1.1), and four Symbols icons
(CC0 1.0). Project backups use Doory's `.doory` format with embedded uploads.
The distribution includes the signed LICENSE, NOTICE and browser dependency
licenses. Keep the attribution visible in the editor and project launcher.
