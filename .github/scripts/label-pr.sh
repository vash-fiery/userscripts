#!/usr/bin/env bash
# Labels one pull request from its title and the files it changes.
#
#   GH_REPO=owner/repo PR=123 .github/scripts/label-pr.sh
#
# Every PR gets one type label (bug, enhancement, maintenance or
# documentation), plus area labels for what it touches. If neither the title
# nor the files settle the type, it gets needs-triage instead, so no PR is
# ever left unlabeled. Labels are only added, never removed, except
# needs-triage once a type is known. Set DRY_RUN=1 to print without writing.
set -euo pipefail

: "${GH_REPO:?}" "${PR:?}"

pr=$(gh api "repos/$GH_REPO/pulls/$PR")
TITLE=$(jq -r .title <<<"$pr")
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
has '^\.github/workflows/' && add github_actions
has '(^|/)package(-lock)?\.json$' && add dependencies
has '\.md$' && add documentation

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
  chore | refactor | remove | delete | drop | clean | cleanup | tidy | rename | move | \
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

type=''
# A conventional prefix ("fix:", "chore(ci):") decides; a plain "Site:" scope
# is not a type, so then the first word of the rest decides.
[[ -n $conv ]] && type=$(type_of "$conv")
[[ -z $type ]] && type=$(type_of_word "$word")

# --- Type, from the files, when the title did not say -----------------------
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
for l in $(printf '%s\n' "${labels[@]}" | sort -u); do
  if grep -Fxq "$l" <<<"$existing"; then
    args+=(-f "labels[]=$l")
  else
    echo "::warning::label '$l' does not exist in $GH_REPO; skipped"
  fi
done

echo "PR #$PR \"$TITLE\" -> ${labels[*]:-(none)}"
[[ -n ${DRY_RUN:-} ]] && exit 0

if ((${#args[@]})); then
  gh api -X POST "repos/$GH_REPO/issues/$PR/labels" "${args[@]}" \
    --jq '"labels: " + ([.[].name] | join(", "))'
fi
if [[ -n $type ]] && grep -Fxq needs-triage <<<"$current"; then
  gh api -X DELETE "repos/$GH_REPO/issues/$PR/labels/needs-triage" --silent
fi
