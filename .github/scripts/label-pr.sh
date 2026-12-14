#!/usr/bin/env bash
# Labels one pull request from its title, its head branch and the files it
# changes, adds a label named after the bot that opened it, and assigns the
# repository owner.
#
#   GH_REPO=owner/repo PR=123 .github/scripts/label-pr.sh
#
# Every PR gets one type label (bug, enhancement, maintenance or
# documentation), plus area labels for what it touches. If neither the title,
# the branch nor the files settle the type, it gets needs-triage instead, so
# no PR is ever left unlabeled. Labels are only added, never removed, except
# needs-triage once a type is known. Set DRY_RUN=1 to print without writing.
set -euo pipefail

: "${GH_REPO:?}" "${PR:?}"

pr=$(gh api "repos/$GH_REPO/pulls/$PR")
TITLE=$(jq -r .title <<<"$pr")
HEAD_REF=$(jq -r .head.ref <<<"$pr")
OWNER=$(jq -r .base.repo.owner.login <<<"$pr")
AUTHOR=$(jq -r .user.login <<<"$pr")
AUTHOR_TYPE=$(jq -r .user.type <<<"$pr")
BODY=$(jq -r '.body // ""' <<<"$pr")
current=$(jq -r '.labels[].name' <<<"$pr")
files=$(gh api "repos/$GH_REPO/pulls/$PR/files?per_page=100&page=1" --jq '.[].filename')
for page in 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do
  more=$(gh api "repos/$GH_REPO/pulls/$PR/files?per_page=100&page=$page" --jq '.[].filename')
  [[ -z $more ]] && break
  files+=$'\n'"$more"
done

has() { grep -Eq "$1" <<<"$files"; }
# True when every changed file matches the pattern.
only() { [[ -n $files ]] && ! grep -Evq "$1" <<<"$files"; }

labels=()
add() { labels+=("$@"); }

# --- Area, from the files ---------------------------------------------------
has '^\.github/workflows/' && add 'github actions'
has '(^|/)package(-lock)?\.json$' && add dependencies
has '\.md$' && add documentation

# --- Area, from the head branch ---------------------------------------------
# "dependabot/github_actions/…", "deps/…", "a11y/…" and the like.
branch=${HEAD_REF,,}
prefix=''
[[ $branch == */* ]] && prefix=${branch%%/*}
case $prefix in
dependabot | renovate | deps | dep | dependencies) add dependencies ;;
a11y | accessibility) add accessibility ;;
esac
[[ $branch =~ ^dependabot/github[_-]actions/ ]] && add 'github actions'

# --- Bot, from who opened it ------------------------------------------------
# A bot account ("dependabot[bot]" -> "dependabot"), or Claude Code,
# which opens PRs under the user's own account but signs the description
# ("Generated with/by [Claude Code]") and names its branches "claude/…".
bot=''
if [[ $AUTHOR_TYPE == Bot || $AUTHOR == *'[bot]' ]]; then
  bot=${AUTHOR%\[bot\]}
elif [[ $BODY =~ Generated\ (with|by)\ \[Claude\ Code\] || $BODY == *claude.ai/code* ||
  $HEAD_REF == claude/* ]]; then
  bot=claude
fi
bot=${bot,,}
bot=${bot//[^a-z0-9-]/-}
[[ -n $bot ]] && add "$bot"

# --- Type, from the title ---------------------------------------------------
# Strip leading "[prefix]", "Scope:" and conventional "type(scope)!:" parts,
# but remember a conventional type when there is one.
t=$TITLE
conv=''
while :; do
  if [[ $t =~ ^\[[^]]*\][[:space:]]*(.*)$ ]]; then
    t=${BASH_REMATCH[1]}
  elif [[ $t =~ ^([A-Za-z][A-Za-z0-9_./-]*)(\([^\)]*\))?!?:[[:space:]]+(.*)$ ]]; then
    [[ -z $conv ]] && conv=${BASH_REMATCH[1],,}
    t=${BASH_REMATCH[3]}
  else
    break
  fi
done
word=$(grep -Eo '^[A-Za-z-]+' <<<"$t" | tr '[:upper:]' '[:lower:]' || true)

type_of() {
  case $1 in
  fix | bug | bugfix | hotfix | repair | correct | resolve | patch | prevent | \
    avoid | handle | stop | guard | restore | recover | unbreak)
    echo bug
    ;;
  feat | feature | add | new | implement | support | restyle | redesign | \
    improve | update | list | show | enable | allow | make | introduce | expose | \
    extend | enhance | optimize | optimise | speed | fingerprint | build | create | \
    let | upgrade | scaffold | publish | display | style | give | label | polish | \
    tweak | refine | adjust | tune | rework | change | set | apply | increase | \
    reduce | shrink | enlarge | align | center | centre | highlight | animate | \
    link | integrate | auto | assign | detect | preview | sort | filter | search | \
    theme | bevel | darken | lighten | color | colour | widen | narrow | open | \
    recognize | recognise | teach | accept | match | cover | catch | understand)
    echo enhancement
    ;;
  chore | refactor | remove | strip | delete | drop | clean | cleanup | tidy | rename | move | \
    revert | bump | format | lint | simplify | deprecate | disable | ci | test | \
    perf | reorganize | reorganise | migrate | pin | unpin | replace | switch | \
    use | split | merge | extract | consolidate | dedupe | prune | ignore | \
    configure | config | setup | archive)
    echo maintenance
    ;;
  docs | doc | document | readme | explain | describe | clarify)
    echo documentation
    ;;
  esac
}

# Looks a title word up as is, then without a common ending, so "Fixes",
# "Fixed", "Giving", "Setting" and "Labels" count like "Fix", "Give", "Set"
# and "Label".
type_of_word() {
  local w=$1 c t
  for c in "$w" "${w%s}" "${w%es}" "${w%ed}" "${w%d}" "${w%ing}" \
    "${w%ing}e" "${w%?ing}" "${w%?ed}"; do
    [[ -n $c ]] || continue
    t=$(type_of "$c")
    if [[ -n $t ]]; then
      echo "$t"
      return
    fi
  done
}

# The type a head branch's prefix names: "fix/…", "feat/…", "chore/…",
# "docs/…", and GitHub's own "revert-123-…" branches.
branch_type() {
  case $prefix in
  fix | bugfix | hotfix | bug) echo bug ;;
  feat | feature | features | enhancement) echo enhancement ;;
  chore | refactor | ci | build | maint | maintenance | cleanup | revert | \
    dependabot | renovate | deps | dep | dependencies) echo maintenance ;;
  docs | doc | documentation) echo documentation ;;
  *)
    if [[ $branch == revert-* ]]; then echo maintenance; fi
    ;;
  esac
}
# The first word after the prefix: "claude/fix-labels" -> "fix".
slug=${branch##*/}
slug_word=$(grep -Eo '^[a-z]+' <<<"$slug" || true)

# A scope of two or three words ("PR triage: …") hides the verb behind it.
# Skip it, unless its own first word is a verb ("Fix stale icon: …").
if [[ -z $(type_of_word "$word") && $t =~ ^[A-Za-z][A-Za-z0-9_./-]*([[:space:]]+[A-Za-z0-9_./-]+){1,2}:[[:space:]]+(.*)$ ]]; then
  t=${BASH_REMATCH[2]}
  word=$(grep -Eo '^[A-Za-z-]+' <<<"$t" | tr '[:upper:]' '[:lower:]' || true)
fi

type=''
# In order: a conventional title prefix ("fix:", "chore(ci):"), the branch
# prefix ("fix/…"), the title's first word (a plain "Site:" scope is skipped),
# then the first word of the branch name after its prefix.
[[ -n $conv ]] && type=$(type_of "$conv")
[[ -z $type ]] && type=$(branch_type)
[[ -z $type ]] && type=$(type_of_word "$word")
[[ -z $type && -n $slug_word ]] && type=$(type_of_word "$slug_word")

# --- Type, from the files, when the title and branch did not say ------------
if [[ -z $type ]]; then
  if only '\.md$'; then
    type=documentation
  elif only '^(\.github/|\.[^/]+$|.*/\.gitkeep$|package(-lock)?\.json$|LICENSE$)'; then
    # Only CI, dotfile config or dependency manifests changed.
    type=maintenance
  fi
fi

grep -Eiq '\b(a11y|accessib)' <<<"$TITLE" && add accessibility

if [[ -n $type ]]; then
  add "$type"
elif ! grep -Exq 'bug|enhancement|maintenance|documentation|dependencies' <<<"$current"; then
  # Nothing decided the type and nobody set one by hand.
  add needs-triage
fi

# --- Apply --------------------------------------------------------------------
existing=$(gh api "repos/$GH_REPO/labels?per_page=100" --jq '.[].name')
args=()
mapfile -t labels < <(printf '%s\n' "${labels[@]}" | sort -u)
for l in "${labels[@]}"; do
  # A bot label is made the first time that bot opens a PR.
  if [[ -n $bot && $l == "$bot" && -z ${DRY_RUN:-} ]] && ! grep -Fxq "$l" <<<"$existing"; then
    gh api -X POST "repos/$GH_REPO/labels" -f "name=$l" -f color=6f42c1 \
      -f "description=Pull requests and issues opened by $l." --silent && existing+=$'\n'"$l"
  fi
  if grep -Fxq "$l" <<<"$existing" || [[ -n $bot && $l == "$bot" && -n ${DRY_RUN:-} ]]; then
    args+=(-f "labels[]=$l")
  else
    echo "::warning::label '$l' does not exist in $GH_REPO; skipped"
  fi
done

echo "PR #$PR \"$TITLE\" ($HEAD_REF) -> ${labels[*]:-(none)}; assign $OWNER"
[[ -n ${DRY_RUN:-} ]] && exit 0

if ((${#args[@]})); then
  gh api -X POST "repos/$GH_REPO/issues/$PR/labels" "${args[@]}" \
    --jq '"labels: " + ([.[].name] | join(", "))'
fi
if [[ -n $type ]] && grep -Fxq needs-triage <<<"$current"; then
  gh api -X DELETE "repos/$GH_REPO/issues/$PR/labels/needs-triage" --silent
fi

# --- Assign the repository owner ----------------------------------------------
# An organization can't be assigned, so a failure here only warns.
gh api -X POST "repos/$GH_REPO/issues/$PR/assignees" -f "assignees[]=$OWNER" \
  --jq '"assignees: " + ([.assignees[].login] | join(", "))' ||
  echo "::warning::could not assign $OWNER"
