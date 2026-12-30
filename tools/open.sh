#!/bin/zsh
# Opens the planner page. If ~/PlannerPrivate/chrome-profile names a Chrome profile folder (the last part of
# "Profile Path" in chrome://version), it opens there; otherwise in the default browser.
url=http://localhost:8792
profile=$(head -1 "${PLANNER_FOLDER:-$HOME/PlannerPrivate}/chrome-profile" 2>/dev/null)
[[ -n $profile ]] && open -na "Google Chrome" --args --profile-directory="$profile" "$url" || open "$url"
