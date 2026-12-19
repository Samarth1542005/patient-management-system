#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export LITERT_LM_DIR="$PWD/.medgemma"
cli="$PWD/.venv-medgemma/bin/litert-lm"
name=medgemma-2-e4b-it.litertlm
file="$LITERT_LM_DIR/$name"
# litert-community/medgemma-2-e4b-it-litert-lm @ 077ef7b1dcf9f25bc846966d45fbe7f9264a3ddc
sha=559f7104cf562b26d201019879ab3f122b5566817915bdb3b86099c3e6f4d793
case "${1:-serve}" in
  setup)
    if [[ ! -x "$cli" || ! -x ".venv-medgemma/bin/hf" ]]; then
      python3.11 -m venv .venv-medgemma
      .venv-medgemma/bin/python -m pip install 'litert-lm==0.21.0' huggingface-hub
    fi
    mkdir -p "$LITERT_LM_DIR"
    if [[ ! -f "$file" ]]; then
      if [[ -f "$HOME/Downloads/$name" ]]; then
        cp "$HOME/Downloads/$name" "$file"
      else
        .venv-medgemma/bin/hf download litert-community/medgemma-2-e4b-it-litert-lm "$name" \
          --revision 077ef7b1dcf9f25bc846966d45fbe7f9264a3ddc --local-dir "$LITERT_LM_DIR"
      fi
    fi
    echo "$sha  $file" | shasum -a 256 -c -
    "$cli" import "$file" medgemma-2-e4b
    ;;
  serve)
    if [[ ! -f "$LITERT_LM_DIR/models/medgemma-2-e4b/model.litertlm" ]]; then
      echo 'Model missing. Run bash scripts/medgemma.sh setup first.' >&2
      exit 1
    fi
    echo "Starting MedGemma at http://127.0.0.1:9379. Press Ctrl+C to stop."
    # The CLI can include the input in error output. Never persist or echo it.
    "$cli" serve --host 127.0.0.1 --port 9379 --config scripts/medgemma.json >/dev/null 2>&1 || {
      echo "MedGemma exited. Check the model setup and whether port 9379 is in use." >&2
      exit 1
    }
    ;;
  *) echo 'Usage: bash scripts/medgemma.sh [setup|serve]' >&2; exit 2 ;;
esac
