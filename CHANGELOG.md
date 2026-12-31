# Changelog

## 0.1.3

- Published from GitHub Actions, so npm shows which commit the package was built from.
- The npm homepage is now the browser demo. The tool is unchanged.

## 0.1.2

- Scores sent as whole numbers (`5`) are now read like their text (`"5"`). Other values are still refused.
- A bad score now gives a one-line message instead of listing every allowed value.

## 0.1.1

- Pinned `isncsci` to exactly 2.0.6, so a new algorithm release can't change results without a new version of this server.
- Each result now includes `algorithm`, the package and version that produced it.
- The README covers a known difference between `isncsci` 2.0.6 and its unreleased code.
- Added a [browser demo](https://williamblake.dev/isncsci). It isn't part of the npm package.

## 0.1.0

- First version: `classify_exam`, with scores given by level or by range.
