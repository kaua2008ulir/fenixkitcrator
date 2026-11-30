# Project rules
- Alpha Kits project documents live in `src/lib/alpha/` as a versioned type (`AlphaProject`) with converters from older formats; why: preserve saved projects across editor rebuilds.
- The original kit geometry is imported verbatim as JSON (`kit-model.json`); why: the mold must not be redrawn or shifted.
