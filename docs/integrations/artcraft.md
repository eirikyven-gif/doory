# ArtCraft web build

Run `npm ci` and `npm run build:artcraft` in `frontend/` with Node.js 22.
Deploy `dist-artcraft/` with the ArtCraft package. The editor frame loads assets
from `/artcraft/apps/doory/` and the ArtCraft host opens at `/artcraft/doory/`.
The host provides the ArtCraft session, file picker and revision checks.

The build uses the guest adapter and IndexedDB. It includes the four original ArtCraft
templates, ten Doory gallery templates, and A5, A3 and A2 adaptations of gallery
designs. The gallery résumé supplies the A4 template. The project launcher also
offers blank designs in A5, A4, A3 and A2.

The gallery photographs and Latin font faces ship with the editor, with CC0
photo credits in THIRD_PARTY.md and individual font licenses in `licenses/`.
Project backups use Doory's `.doory` format with embedded uploads and template
photos. The four Symbols icons use CC0 1.0.
The distribution includes the signed LICENSE, NOTICE and browser dependency
licenses. Keep the attribution visible in the editor and project launcher.
