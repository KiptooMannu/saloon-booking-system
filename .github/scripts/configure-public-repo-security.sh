#!/usr/bin/env bash
set -Eeuo pipefail

: "${GH_TOKEN:?GH_PAT repository secret is required}"
: "${SECURITY_OWNER:=KiptooMannu}"
: "${DRY_RUN:=false}"

tmp_root="$(mktemp -d)"
trap 'rm -rf "$tmp_root"' EXIT

summary="${GITHUB_STEP_SUMMARY:-/dev/null}"
echo "## Public repository security maintenance" >> "$summary"
echo "Repository count; alerts; configuration action" >> "$summary"

repositories_file="$tmp_root/repositories.txt"
if ! gh repo list "$SECURITY_OWNER" --limit 1000 --visibility public --json nameWithOwner,isArchived \
  --jq '.[] | select(.isArchived == false) | .nameWithOwner' > "$repositories_file"; then
  echo "::error::Unable to enumerate public repositories for $SECURITY_OWNER."
  exit 1
fi
mapfile -t repositories < "$repositories_file"

echo "Checking ${#repositories[@]} public repositories."

for repository in "${repositories[@]}"; do
  echo "== $repository =="

  alert_count="unknown"
  if alerts="$(gh api --paginate "repos/$repository/dependabot/alerts?state=open&per_page=100" --jq 'length' 2>/dev/null)"; then
    alert_count="$(printf '%s\n' "$alerts" | awk '{total += $1} END {print total + 0}')"
  else
    echo "Unable to read open Dependabot alerts (token or repository policy may block access)."
  fi

  if [[ "$DRY_RUN" == "true" ]]; then
    echo "Dry run: dependency configuration and alert checks only."
    echo "| $repository | $alert_count | report-only |" >> "$summary"
  else
    if ! gh api "repos/$repository/vulnerability-alerts" --method PUT >/dev/null; then
      echo "Unable to enable vulnerability alerts."
    fi
    if ! gh api "repos/$repository/automated-security-fixes" --method PUT >/dev/null; then
      echo "Unable to enable automated security fixes."
    fi
  fi

  checkout="$tmp_root/$(echo "$repository" | tr '/' '_')"
  if ! gh repo clone "$repository" "$checkout" -- --depth 1 >/dev/null 2>&1; then
    echo "Unable to clone repository."
    echo "| $repository | $alert_count | clone failed |" >> "$summary"
    continue
  fi

  (
    cd "$checkout"
    default_branch="$(gh repo view "$repository" --json defaultBranchRef --jq '.defaultBranchRef.name')"
    if [[ -z "$default_branch" || "$default_branch" == "null" ]]; then
      echo "Unable to determine default branch."
      exit 0
    fi
    git config user.name "GitHub Actions"
    git config user.email "actions@github.com"

    if [[ -f .github/dependabot.yml ]]; then
      echo "Existing .github/dependabot.yml found; preserving it."
      echo "| $repository | $alert_count | existing configuration preserved |" >> "$summary"
      exit 0
    fi

    python3 - "$PWD" <<'PY'
import sys
from pathlib import Path

root = Path(sys.argv[1])

ecosystems = []
for directory in [root] + [p for p in root.rglob("*") if p.is_dir() and ".git" not in p.parts]:
    relative = directory.relative_to(root)
    if any(part in {".git", "node_modules", "vendor", ".venv", "dist", "build"} for part in relative.parts):
        continue
    if any(part.startswith(".") and part != ".github" for part in directory.relative_to(root).parts):
        continue
    depth = len(relative.parts)
    if depth > 3:
        continue
    dir_name = "/" if relative == Path(".") else "/" + relative.as_posix()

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
      echo "| $repository | $alert_count | no supported manifest |" >> "$summary"
      continue
    fi

    if [[ "$DRY_RUN" == "true" ]]; then
      echo "Dry run: would propose Dependabot configuration."
      echo "| $repository | $alert_count | dry-run configuration proposed |" >> "$summary"
      continue
    fi

    branch="security/dependabot-config"
    if git ls-remote --exit-code --heads origin "$branch" >/dev/null 2>&1; then
      echo "Configuration branch already exists; skipping."
      echo "| $repository | $alert_count | configuration branch exists |" >> "$summary"
      continue
    fi

    if ! git switch -c "$branch" "origin/$default_branch"; then
      echo "Unable to create configuration branch."
      echo "| $repository | $alert_count | branch creation failed |" >> "$summary"
      continue
    fi
    git add .github/dependabot.yml
    if ! git diff --cached --quiet; then
      git commit -m "Configure automated security dependency updates"
    fi
    if git push origin "HEAD:$branch"; then
      gh pr create --repo "$repository" --base "$default_branch" --head "$branch" \
        --title "Configure Dependabot security updates" \
        --body "Automated configuration for repository dependency security updates." || true
      echo "| $repository | $alert_count | configuration branch pushed |" >> "$summary"
    else
      echo "Unable to push configuration branch."
      echo "| $repository | $alert_count | push failed |" >> "$summary"
    fi
  ) || echo "::warning::Repository processing failed: $repository"
done
