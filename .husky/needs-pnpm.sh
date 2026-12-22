# Shared by the hooks: explains the fix when pnpm is missing, instead of a bare "not found".
if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm isn't on your PATH. Run 'corepack enable' once, then try again." >&2
  exit 1
fi
