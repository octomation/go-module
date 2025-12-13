# shellcheck source=../git/core.bash  # @root
# shellcheck source=../utils/print.bash # @fatal

# Example: run tools go mod tidy
tools() {
  [[ ${#@} -gt 0 ]] || @fatal 'usage: run tools <command> [-- <command>]...'
  pushd "$(@root)/tools" >/dev/null || exit 1
  trap 'popd >/dev/null' ERR

  local arg args=()
  for arg in "${@}"; do
    shift

    if [[ ${#args[@]} -eq 0 ]]; then
      case "${arg}" in
      --) continue ;;
      *) args+=("${arg}") ;;
      esac
      continue
    fi

    if [[ "${arg}" == '--' ]]; then
      "${args[@]}"
      args=()
      continue
    fi
    args+=("${arg}")
  done
  "${args[@]}"

  popd >/dev/null || exit 1
}
