#!/usr/bin/env bash
# Crée sur le bureau (et dans le menu des applications) un raccourci qui ouvre Physique Chimie en Poche.
# Pour un PC sous Linux : l'équivalent de « Créer le raccourci bureau.bat » (qui ne marche que sous Windows).
#
# À lancer depuis ce dossier, une fois le dossier copié à sa place définitive sur le PC (le raccourci pointe vers
# cet emplacement : si le dossier est déplacé, relancer ce script) :
#   - clic droit sur ce fichier > Propriétés > Permissions > cocher « Autoriser l'exécution », puis double-clic > « Exécuter » ;
#   - ou clic droit dans le dossier > « Ouvrir dans un terminal », puis taper :  bash creer-raccourci-linux.sh
#
# Navigateur : Chromium, Chrome, Edge ou Brave de préférence (l'appli s'ouvre dans sa propre fenêtre, et les applis
# partagent la progression et les trophées) ; sinon Firefox, sinon le navigateur par défaut.

set -u
cd "$(dirname "$(readlink -f "$0")")" || exit 1
racine="$(pwd)"

if [ ! -f "$racine/index.html" ]; then
  echo "Ce script doit rester dans le dossier « Physique Chimie en poche » (à côté de index.html)."
  exit 1
fi

# Adresse de la page (espaces et accents encodés) ; dans un fichier .desktop, « % » s'écrit « %% »
if command -v python3 >/dev/null 2>&1; then
  page="$(python3 -c 'import pathlib, sys; print(pathlib.Path(sys.argv[1]).as_uri())' "$racine/index.html")"
else
  page="file://$(printf '%s' "$racine/index.html" | sed 's/ /%20/g')"
fi
page_desktop="${page//%/%%}"

navigateur=""
for n in chromium chromium-browser google-chrome google-chrome-stable microsoft-edge microsoft-edge-stable brave-browser; do
  if command -v "$n" >/dev/null 2>&1; then navigateur="$(command -v "$n")"; break; fi
done
if [ -n "$navigateur" ]; then
  commande="\"$navigateur\" --app=\"$page_desktop\" --start-maximized"
elif command -v firefox >/dev/null 2>&1; then
  commande="firefox --new-window \"$page_desktop\""
  echo "Attention : seul Firefox a été trouvé. L'appli s'ouvrira dans un onglet, et la progression risque de ne pas être"
  echo "partagée entre les applis. Installer Chromium (logithèque) puis relancer ce script donne un meilleur résultat."
else
  commande="xdg-open \"$page_desktop\""
fi

# Dossier du bureau, quelle que soit la langue (Bureau, Desktop…)
bureau="$(xdg-user-dir DESKTOP 2>/dev/null)"
if [ -z "$bureau" ] || [ "$bureau" = "$HOME" ] || [ ! -d "$bureau" ]; then
  for d in "$HOME/Bureau" "$HOME/Desktop"; do [ -d "$d" ] && bureau="$d" && break; done
fi

contenu="[Desktop Entry]
Type=Application
Version=1.0
Name=Physique Chimie en Poche
Comment=Les applis de physique-chimie du collège
Exec=$commande
Icon=$racine/portail/icone-512.png
Terminal=false
Categories=Education;Science;
"

# Menu des applications
menu="$HOME/.local/share/applications"
mkdir -p "$menu"
printf '%s' "$contenu" > "$menu/physique-chimie-en-poche.desktop"
chmod +x "$menu/physique-chimie-en-poche.desktop"

# Bureau : le lanceur doit être exécutable et, sous GNOME, marqué « de confiance » pour se lancer d'un double-clic
if [ -n "$bureau" ] && [ -d "$bureau" ]; then
  lanceur="$bureau/physique-chimie-en-poche.desktop"
  printf '%s' "$contenu" > "$lanceur"
  chmod +x "$lanceur"
  gio set "$lanceur" metadata::trusted true 2>/dev/null
  echo "Raccourci créé sur le bureau : $lanceur"
  echo "Si le bureau l'affiche comme un fichier texte : clic droit sur l'icône > « Autoriser le lancement »."
else
  echo "Bureau introuvable : le raccourci est seulement dans le menu des applications."
fi
echo "Raccourci ajouté au menu des applications (rubrique Éducation)."
echo "Navigateur utilisé : ${navigateur:-${commande%% *}}"
echo
read -r -p "Appuie sur Entrée pour fermer." _ 2>/dev/null || true
