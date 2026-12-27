# Site languages

English is the original (`src/content/pages.json`). `/bn/ /zh/ /ar/ /hi/ /es/ /fr/ /pt/ /ru/` are generated: never edit those folders by hand.

After changing English text:

1. Update the matching entry in each `lang/*.json` (the key is the English text).
2. Run `python3 src/build.py`. It lists any text that has no translation yet; that text is shown in English until it is added.

`keep.json` lists text that stays in English on purpose (paper titles, names, venues).
