# Building Coffee

```sh
npm install
npm start           # run from source
npm run dist        # build the installer into dist/
npm run release     # publish a new version (bump "version" in package.json, commit, push, set GH_TOKEN)
```

Running from source uses its own profile, `%APPDATA%\Coffee (dev)`, so it never touches the installed Coffee's sign-ins (the installed app encrypts its cookies and plain Electron can't read them).

Before a release, add the new version's notes to the top of `src/main/patch-notes.js` and drop the oldest so four remain (the What's new page shows this version and the three before it). `npm run release` stops if the version has no notes.

## Checking a download

Run `Get-FileHash` on the installer in PowerShell and compare the result with the SHA-256 shown next to the file on the release page. The installer isn't signed yet, because signing certificates cost money.

## Ad blocking

Coffee uses the same filter lists as uBlock Origin, kept up to date automatically.

## Browser identity

Coffee tells most sites it is Chrome, so they don't serve degraded pages. Google sign-in and YouTube check that claim against how the browser behaves and reject it, so those hosts (`HONEST_HOSTS` in `src/main/compat.js`, with the same list in `src/preload/compat.js`) get Electron's own user agent instead.

When YouTube's check fails, videos start normally, never load past 60 seconds, then stop with "Something went wrong. Refresh or try again later." To test a change here, play a video for more than a minute with ad blocking on, then off. `npx electron scripts/test-client-hints.js` checks the host list and the headers.

## License

Coffee is free software under the [GNU GPL v3](../LICENSE). It includes uBlock Origin's scriptlets; see [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

To report a security problem, see [SECURITY.md](../SECURITY.md).
