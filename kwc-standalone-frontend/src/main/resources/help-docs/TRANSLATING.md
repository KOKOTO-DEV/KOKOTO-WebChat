# KOKOTO WebChat local Help translation

KWC includes English, Korean, Japanese, and Simplified Chinese Help inside the server JAR, so the WebChat Help button works without Internet access.
The files remain Markdown for easy translation, but the browser Help view renders them as styled HTML and rewrites links between canonical `.md` pages back into the local Help site. Raw HTML in a custom translation is escaped rather than executed. Each Help page also exposes the matching online GitHub documentation and the English Wiki at the top and bottom.

To provide another language on this server:

1. Copy `docs/_template/en/` to `docs/<locale>/`, for example `docs/de/` or `docs/de-DE/`.
2. Translate the Markdown text in that copied directory.
3. Keep the canonical filenames unchanged (`README.md`, `01-installation.md` ... `17-reference.md`).
4. Keep command names, configuration keys, code blocks, URLs, and placeholders unchanged unless the documentation itself explicitly says otherwise.
5. Reload/restart KWC or simply reopen Help. KWC reads custom Help files on request; a complete restart is not required just for text edits.

Custom locale directories are server-local and are not overwritten by KWC updates. The `_template/en/` directory is a generated current-English template and may be refreshed by KWC on startup, so do not edit the template in place.

Resolution order is: server custom locale -> bundled official locale -> bundled English fallback.
