from pathlib import Path
import re, sys
root=Path(__file__).resolve().parents[1]
bat=(root/'kwc-platform-forge/build-target.bat').read_text('utf-8')
ps=(root/'kwc-platform-forge/repair-mavenizer-cache.ps1').read_text('utf-8')
checks={
 'delayed expansion': 'EnableDelayedExpansion' in bat,
 'repair helper called': 'repair-mavenizer-cache.ps1' in bat,
 'retry only on repair code': '"!REPAIR_RC!"=="10"' in bat,
 'retry message': 'retrying Minecraft %MC% once' in bat,
 'zip validation': 'System.IO.Compression.ZipFile]::OpenRead' in ps,
 'forge mavenizer scope': "mavenizer\\caches\\maven\\forge" in ps,
 'corrupt only deletion': 'Remove-Item -LiteralPath $path -Force' in ps,
 'repair exit': 'exit 10' in ps,
}
for k,v in checks.items():
    if not v:
        print('FAIL',k); sys.exit(1)
# release notes parity remains exact
m=(root/'distribution/modrinth/RELEASE_NOTES_5.4.0.md').read_bytes()
c=(root/'distribution/curseforge/CHANGELOG_5.4.0.md').read_bytes()
if m!=c:
    print('FAIL release note parity'); sys.exit(1)
print(f'KWC_533_FORGE_CACHE_RECOVERY_PASS assertions={len(checks)+1}')
