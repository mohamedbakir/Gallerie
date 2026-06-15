# Gallerie

Application desktop pour parcourir un dossier monte avec VeraCrypt.

## Organisation attendue

Le dossier choisi doit contenir un dossier par acteur/actrice :

```text
V:\Galerie\
  Nom Acteur\
    images\
      photo-1.jpg
      photo-2.png
    videos\
      video-1.mp4
      video-2.mkv
```

Les dossiers `images` et `videos` peuvent aussi s'appeler `Images`, `VIDEOS`, etc.

## Lancer l'application

```powershell
npm.cmd install
npm.cmd start
```

## Creer un executable portable

```powershell
npm.cmd run package
```

Le fichier a lancer sera :

```text
release\win-unpacked\Gallerie.exe
```

## Creer une version installable Windows

```powershell
npm.cmd run dist
```

Les fichiers generes seront :

```text
release\Gallerie-Setup-0.1.0.exe
release\Gallerie-Portable-0.1.0.exe
```

Le setup cree les raccourcis Windows et utilise l'icone de l'application. La version portable se lance directement sans installation.

## Notes

- VeraCrypt doit etre monte avant d'ouvrir le dossier dans l'application.
- Les chemins ne sont pas envoyes ailleurs : l'application lit uniquement les fichiers locaux.
- La lecture video depend des formats supportes par Chromium/Electron. MP4/H.264 est le format le plus fiable.
