#!/usr/bin/env bash
# Rebuild the photo-material pack (assets/ph) from Poly Haven. Everything here is CC0: free for
# commercial use, no credit needed. You only need this if assets/ph is missing or incomplete —
# normally it comes with the repo. Safe to re-run; it skips files that are already there.
#   bash studio/fetch-assets.sh
set -uo pipefail
cd "$(dirname "$0")"
DEST=$(readlink -f assets 2>/dev/null || echo assets)/ph
mkdir -p "$DEST"

CDN=https://dl.polyhaven.org/file/ph-assets

# 1k textures: <poly haven id>. Each gives _col (diffuse), _nrm (OpenGL normal) and _rough.
TEX="asphalt_02 bark_willow_02 brown_mud_02 clay_plaster concrete_pavement fabric_pattern_07
     forest_ground_04 lichen_rock painted_plaster_wall palm_tree_bark red_laterite_soil_stones
     rough_linen sparse_grass thatch_roof_angled wood_floor"

# 2k skies: <local name>=<poly haven id>
SKY="qwantani_dusk_2_puresky=qwantani_dusk_2_puresky
     qwantani_dawn_puresky=qwantani_dawn_puresky
     kloofendal_43d_clear_puresky=kloofendal_43d_clear_puresky
     sky_day=kloofendal_48d_partly_cloudy_puresky"

get() {  # get <url> <destination file>
  [ -s "$2" ] && { printf '  have  %s\n' "$(basename "$2")"; return 0; }
  if curl -fL --retry 3 --retry-delay 2 -s -o "$2.part" "$1" && [ -s "$2.part" ]; then
    mv "$2.part" "$2"; printf '  got   %-44s %s\n' "$(basename "$2")" "$(du -h "$2" | cut -f1)"
  else
    rm -f "$2.part"; printf '  MISS  %-44s %s\n' "$(basename "$2")" "$1"; FAILED=$((FAILED + 1))
  fi
}

FAILED=0
echo "Textures (1k) -> $DEST"
for id in $TEX; do
  get "$CDN/Textures/jpg/1k/$id/${id}_diff_1k.jpg"   "$DEST/${id}_col.jpg"
  get "$CDN/Textures/jpg/1k/$id/${id}_nor_gl_1k.jpg" "$DEST/${id}_nrm.jpg"
  get "$CDN/Textures/jpg/1k/$id/${id}_rough_1k.jpg"  "$DEST/${id}_rough.jpg"
done

echo "Skies (2k HDR)"
for pair in $SKY; do
  get "$CDN/HDRIs/hdr/2k/${pair#*=}_2k.hdr" "$DEST/${pair%%=*}.hdr"
done

cat > "$DEST/SOURCES.md" <<'EOF'
# Photo materials

All from Poly Haven (polyhaven.com), CC0 (public domain): free to use commercially, no credit required.
Textures are 1k (colour, OpenGL normal, roughness); skies are 2k HDR.
Re-download them any time with `bash studio/fetch-assets.sh`.
EOF

echo
N=$(ls "$DEST" | wc -l | tr -d ' ')
echo "$N files in $DEST"
[ "$FAILED" -eq 0 ] && echo "All downloaded." || {
  echo "$FAILED file(s) failed. Poly Haven may have renamed them — search the name on polyhaven.com,"
  echo "download the 1k JPG (or 2k HDR) by hand and save it under the name shown above."
}
