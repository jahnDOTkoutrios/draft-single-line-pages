#!/bin/zsh -f
# Run explicitly from Finder or Terminal after extracting the complete ZIP.
set -eu
root=${0:A:h}
helper="$root/Helpers/relink.py"

restore_error() { print -u2 -r -- "$1"; exit 1; }
restore_usage() {
    print -r -- "Restore Blender Rigs.command [Studio.glb [source-folder [new-folder [shot-ID]]]]"
    print -r -- "Without arguments the launcher finds one GLB beside it and looks for local V2 sources."
    print -r -- "Use the original 4K V2 folder or Studio V2/Sources. A shot ID like 01b limits the restore."
}
if [[ ${1:-} == --help || ${1:-} == -h ]]; then restore_usage; exit 0; fi
if (( $# > 4 )); then restore_usage; exit 2; fi
[[ -f "$helper" && ! -L "$helper" && ! -L "$root/Helpers" ]] ||
    restore_error "Unzip the entire Studio download. Keep Helpers/relink.py beside the launcher in its Helpers folder."

blender=${BLENDER:-}
if [[ -z "$blender" ]]; then
    for app in /Applications/Blender.app "$HOME/Applications/Blender.app"; do
        if [[ -x "$app/Contents/MacOS/Blender" ]]; then blender="$app"; break; fi
    done
fi
if [[ -d "$blender" && "$blender" == *.app ]]; then blender="$blender/Contents/MacOS/Blender"; fi
[[ "$blender" == /* && -x "$blender" && -f "$blender" ]] ||
    restore_error "Install Blender 5 in Applications or set BLENDER to the full path of your Blender app."

if (( $# > 0 )); then
    glb=${1:a}
else
    candidates=("$root"/*.[gG][lL][bB](.N))
    if (( ${#candidates} == 1 )); then
        glb=$candidates[1]
    else
        glb=$(/usr/bin/osascript - "$root" <<'APPLESCRIPT'
on run args
    set initialFolder to POSIX file (item 1 of args) as alias
    try
        set rigFile to choose file with prompt "Select a GLB exported from Animation Studio with In Motion rig shots." default location initialFolder of type {"glb"}
        return POSIX path of rigFile
    on error number -128
        return ""
    end try
end run
APPLESCRIPT
)
        [[ -n "$glb" ]] || exit 0
    fi
fi
[[ -f "$glb" && ! -L "$glb" && "${glb:e:l}" == glb ]] ||
    restore_error "Choose a local .glb file from Animation Studio."

# The export contains camera metadata. Only local files supply the original rigs.
sources=""
locate_v2_sources() {
    local folder
    for folder in "$1/Sources" "$1"; do
        if [[ -d "$folder/Scenes" && -f "$folder/Edit/Camera map.json" &&
              ! -L "$folder/Scenes" && ! -L "$folder/Edit" && ! -L "$folder/Edit/Camera map.json" ]]; then
            sources=${folder:A}
            return 0
        fi
    done
    return 1
}
if (( $# >= 2 )); then
    locate_v2_sources "${2:a}" || restore_error "Choose a V2 source folder with Scenes and Edit/Camera map.json."
else
    for folder in "$HOME/Downloads/Draft - In Motion - Studio V2" "$HOME/Downloads/Draft - In Motion - 4K V2" \
                  "${glb:h}" "$root" "${root:h}/Draft - In Motion - Studio V2" "${root:h}/Draft - In Motion - 4K V2"; do
        if locate_v2_sources "$folder"; then break; fi
    done
    if [[ -z "$sources" ]]; then
        choice=$(/usr/bin/osascript <<'APPLESCRIPT'
try
    set sourceFolder to choose folder with prompt "Choose your original Draft – In Motion – 4K V2 or Studio V2 folder. The restore needs the private Blender scenes and camera map."
    return POSIX path of sourceFolder
on error number -128
    return ""
end try
APPLESCRIPT
)
        [[ -n "$choice" ]] || exit 0
        locate_v2_sources "$choice" ||
            restore_error "No V2 scenes or camera map found. Choose the folder containing Scenes and Edit/Camera map.json."
    fi
fi

if (( $# >= 3 )); then
    dest=${3:a}
else
    parent=${glb:A:h}
    if [[ "$parent" == "$sources" || "$parent" == "$sources/"* ]]; then parent=${sources:h}; fi
    base="$parent/Restored Blender Rigs - $(/bin/date '+%Y-%m-%d %H.%M.%S')"
    dest="$base"
    n=1
    while [[ -e "$dest" || -L "$dest" ]]; do (( ++n )); dest="$base ($n)"; done
fi
[[ -d "${dest:h}" && -w "${dest:h}" ]] || restore_error "Choose an output folder in an existing writable directory."
[[ ! -e "$dest" && ! -L "$dest" ]] || restore_error "Destination already exists. Choose an unused folder name."
filter=()
if (( $# == 4 )); then filter=("$4"); fi
print -r -- "Studio export   $glb"
print -r -- "Original rigs   $sources"
print -r -- "New copies      $dest"
# Use absolute paths and isolate Blender from files in the current directory.
cd /
if ! "$blender" --background --factory-startup --disable-autoexec --python-exit-code 1 \
    --python "$helper" -- "$glb" "$sources" "$dest" "${filter[@]}"; then
    restore_error "Restore stopped. Check Blender’s message above. Any partial copies remain in the new folder."
fi
[[ -s "$dest/Camera map.json" ]] || restore_error "Blender did not produce the camera map."
print -r -- "Ready. Open the editable Blender scenes in $dest"
if (( $# == 0 )) && [[ -t 1 ]]; then /usr/bin/open "$dest"; fi
