# NEMS v0.5.1 update patch

This is an incremental patch for the current NEMS v0.5.0 source you supplied. It is intentionally not a replacement project archive. Keep your current `people.js`, `overview.js`, `navigation.js`, `app.js`, `index.html`, and the rest of your existing module files. In particular, do **not** replace your newer People & HR v0.5.0 file with an older v0.4.0 copy.

## 1. Replace / add JavaScript files

Copy these files into your existing `js/` folder:

- Replace `js/state.js`
- Replace `js/documents.js`
- Add `js/binary-storage.js`
- Add `js/people-photos.js`

## 2. Update script order in your existing `index.html`

Load the binary store immediately after `state.js`, and load the photo extension immediately after your existing People & HR module. The relevant order should be:

```html
<script src="js/mock-data.js"></script>
<script src="js/state.js"></script>
<script src="js/binary-storage.js"></script>
<script src="js/integration.js"></script>
<script src="js/people.js"></script>
<script src="js/people-photos.js"></script>
<script src="js/governance.js"></script>
<script src="js/documents.js"></script>
<script src="js/overview.js"></script>
<script src="js/navigation.js"></script>
<script src="js/app.js"></script>
```

Keep any inline initialization script after these scripts as it currently is.

## 3. Append CSS

Append the contents of `css/theme-and-media-overrides.css` to the end of your existing `css/main.css`. Do not replace your stylesheet with this small override file.

## 4. What changes

### Theme
- The shared `NEMSState` remains the source of truth.
- The sidebar now switches to a light surface in light mode and remains dark in dark mode.
- The header, page surfaces, theme toggle accessibility state, and cross-tab theme changes stay synchronized.

### People & HR profile photos
- The extension works alongside the existing People & HR module without replacing its records or workflows.
- Profile photos can be uploaded, changed and removed from the person profile. Directory and onboarding avatars display the same photo when available.
- Photos are stored as Blobs in IndexedDB using `person-photo:<permanent-person-id>` keys. Maximum upload size is 8 MB; image MIME types only.

### Document Repository files
- Uploaded files are stored as Blobs in IndexedDB, with version-specific keys.
- Record details provide a download action. Replacing a file creates a new version and retains previous file binaries for download from Version history.
- Metadata-only edits retain the current file. Archive, recycle-bin and restore actions do not remove file bytes.
- Seed records are metadata-only; they do not have fake binary content. Upload a file when editing a seed record to enable download.

## 5. Browser storage notes

Structured demo metadata remains in localStorage. Binary files and profile photos use IndexedDB (`nems-binary-storage-v1`). They persist in the same browser profile and origin, but are not uploaded, cloud-synchronized, backed up, or protected by real server authorization. Clearing browser site data can remove them. Use a local HTTP server or HTTPS origin when testing.

## 6. Validation

All JavaScript files in this patch passed `node --check`. The changes are browser-local prototype functionality; real access control, audit enforcement, backups, and managed storage remain production backend responsibilities.
