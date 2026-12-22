#!/usr/bin/env bash
set -uo pipefail

: "${GH_TOKEN:?GH_PAT repository secret is required}"
: "${SECURITY_OWNER:=KiptooMannu}"

tmp_root="$(mktemp -d)"
trap 'rm -rf "$tmp_root"' EXIT

mapfile -t repositories < <(
  gh repo list "$SECURITY_OWNER" --limit 1000 --visibility public --json nameWithOwner,isArchived \
    --jq '.[] | select(.isArchived == false) | .nameWithOwner'
)

echo "Checking ${#repositories[@]} public repositories."

for repository in "${repositories[@]}"; do
  echo "== $repository =="

  if ! gh api "repos/$repository/vulnerability-alerts" --method PUT >/dev/null 2>&1; then
    echo "Unable to enable vulnerability alerts."
  fi
  if ! gh api "repos/$repository/automated-security-fixes" --method PUT >/dev/null 2>&1; then
    echo "Unable to enable automated security fixes."
  fi

  checkout="$tmp_root/$(echo "$repository" | tr '/' '_')"
  if ! gh repo clone "$repository" "$checkout" -- --depth 1; then
    echo "Unable to clone repository."
    continue
  fi

  (
    cd "$checkout" || exit 0
    default_branch="$(gh repo view "$repository" --json defaultBranchRef --jq '.defaultBranchRef.name')"
    git config user.name "GitHub Actions"
    git config user.email "actions@github.com"

    python3 - "$PWD" <<'PY'
import os
import sys
from pathlib import Path

root = Path(sys.argv[1])

ecosystems = []
for directory in [root] + [p for p in root.rglob("*") if p.is_dir() and ".git" not in p.parts]:
    if any(part.startswith(".") and part != ".github" for part in directory.relative_to(root).parts):
        continue
    depth = len(directory.relative_to(root).parts)
    if depth > 3:
        continue
    rel = directory.relative_to(root)
    dir_name = "/" if rel == Path(".") else "/" + rel.as_posix()

    def has(pattern):
        return any(directory.glob(pattern))

    if has("package.json") or has("package-lock.json") or has("yarn.lock") or has("pnpm-lock.yaml"):
        ecosystems.append(("npm", dir_name))
    if has("pom.xml"):
        ecosystems.append(("maven", dir_name))
    if has("build.gradle") or has("build.gradle.kts"):
        ecosystems.append(("gradle", dir_name))
    if has("requirements*.txt") or has("Pipfile") or has("pyproject.toml"):
        ecosystems.append(("pip", dir_name))
    if has("composer.json"):
        ecosystems.append(("composer", dir_name))
    if has("go.mod"):
        ecosystems.append(("gomod", dir_name))
    if has("Gemfile") or has("Gemfile.lock"):
        ecosystems.append(("bundler", dir_name))
    if has("*.csproj") or has("*.sln"):
        ecosystems.append(("nuget", dir_name))
    if has("Cargo.toml"):
        ecosystems.append(("cargo", dir_name))
    if has("Dockerfile") or has("docker-compose.yml") or has("compose.yml"):
        ecosystems.append(("docker", dir_name))

if (root / ".github" / "workflows").is_dir():
    ecosystems.append(("github-actions", "/"))

ecosystems = list(dict.fromkeys(ecosystems))
lines = ["version: 2", "updates:"]
if not ecosystems:
    sys.exit(0)
for ecosystem, directory in ecosystems:
    lines.extend([
        "  - package-ecosystem: " + ecosystem,
        "    directory: \"" + directory + "\"",
        "    schedule:",
        "      interval: \"daily\"",
    ])

target = root / ".github" / "dependabot.yml"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text("\n".join(lines) + "\n", encoding="utf-8")
PY

    if [[ ! -f .github/dependabot.yml ]]; then
      echo "No supported dependency manifest found."
      continue
    fi

    if git diff --quiet -- .github/dependabot.yml; then
      echo "Dependabot configuration already present."
      continue
    fi

    branch="security/dependabot-config"
    if git ls-remote --exit-code --heads origin "$branch" >/dev/null 2>&1; then
      echo "Configuration branch already exists; skipping."
      continue
    fi

    git switch -c "$branch" "origin/$default_branch"
    git add .github/dependabot.yml
    git commit -m "Configure automated security dependency updates"
    if git push origin "HEAD:$branch"; then
      gh pr create --repo "$repository" --base "$default_branch" --head "$branch" \
        --title "Configure Dependabot security updates" \
        --body "Automated configuration for repository dependency security updates." || true
    else
      echo "Unable to push configuration branch."
    fi
  )
done
