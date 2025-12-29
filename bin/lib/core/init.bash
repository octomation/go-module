# shellcheck source=../utils/env.bash # @darwin

init() {
  local from to=${1}
  from=$(go list -m)

  # TODO:debt https://github.com/octomation/maintainer/issues/135
  go mod edit -module "${to}"
  # The template's guide paths belong to its own site.
  if [[ "${from}" == "go.octolab.org/template/module" && "${to}" != "${from}" && ! -L .github ]]; then
    rm -f .github/hugs.json
  fi
  if @darwin; then
    find . -type file -name '*.go' -exec sed -i '' "s|${from}|${to}|g" {} +
  else
    find . -type file -name '*.go' -exec sed -i "s|${from}|${to}|g" {} +
  fi
  make tools format
}
