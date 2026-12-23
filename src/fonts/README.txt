Fonts kept in our own code
==========================

The website used to download these from Google at every build (next/font/google). A failed download
stopped two deploys on 2026-12-23, so the files live here and are loaded with next/font/local.
ESLint refuses next/font/google.

files/<family>-<weight>-<letters>.woff2 are the files Google Fonts served on 2026-12-23, unchanged:
  latin      English, French and other Western European letters
  latin-ext  ğ, ł, ş and other extended Latin letters
Not kept, because no shop language uses them: Vietnamese, Cyrillic and Devanagari.

To add or update a font: put its woff2 files in files/, name them the same way, copy the unicode-range
of each from Google's stylesheet into the localFont() call, and add its copyright line below.

Copyright and licence
---------------------
Fraunces               Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces)
Gloock                 Copyright 2022 The Gloock Project Authors (https://github.com/duartp/gloock)
IBM Plex Sans Arabic   Copyright 2019 IBM Corp. All rights reserved.
Outfit                 Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts)
Poppins                Copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins)
Cormorant Garamond     Copyright 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant)

All are licensed under the SIL Open Font License, Version 1.1: https://openfontlicense.org
Each file also carries its own copyright and licence, unchanged.
