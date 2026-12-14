#!/usr/bin/env bash
# Removes Claude Code attribution from one pull request's description: a
# "Generated with/by [Claude Code](…)" line (with or without the robot emoji
# or italics), a bare claude.ai/code session link, and the "---" rule left
# hanging before them. Run by the PR triage workflow with GitHub's Actions
# token, so the edit is not rewritten on the way; that edit does not start
# another workflow run.
#
#   GH_REPO=owner/repo PR=123 .github/scripts/strip-footer.sh
#
# Set DRY_RUN=1 to print the cleaned description without writing it.
set -euo pipefail

: "${GH_REPO:?}" "${PR:?}"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

gh api "repos/$GH_REPO/pulls/$PR" --jq '.body // ""' >"$tmp/body"

python3 - "$tmp/body" "$tmp/clean" <<'EOF'
import re, sys

src, dst = sys.argv[1], sys.argv[2]
body = open(src, encoding="utf-8").read()

footer = re.compile(
    r"^\s*(?:🤖\s*)?_?Generated (?:with|by) \[Claude Code\]\([^)]*\)_?\s*$"
    r"|^\s*<?https://claude\.ai/code/session_\S*>?\s*$"
)
lines = body.split("\n")
kept = [line for line in lines if not footer.match(line)]

if len(kept) != len(lines):
    # Drop what the footer leaves behind at the end: blank lines and a
    # closing "---" rule.
    while kept and (not kept[-1].strip() or kept[-1].strip() in ("---", "***", "___")):
        kept.pop()
    body = "\n".join(kept).rstrip() + "\n"

open(dst, "w", encoding="utf-8").write(body)
EOF

# gh's --jq output ends in a newline the body may not have, so compare
# without trailing whitespace.
if [[ "$(<"$tmp/body")" == "$(<"$tmp/clean")" ]]; then
  echo "PR #$PR: no Claude Code footer"
  exit 0
fi

if [[ -n ${DRY_RUN:-} ]]; then
  echo "PR #$PR: would remove the Claude Code footer; description becomes:"
  cat "$tmp/clean"
  exit 0
fi

gh api -X PATCH "repos/$GH_REPO/pulls/$PR" -F "body=@$tmp/clean" --silent
echo "PR #$PR: removed the Claude Code footer"
