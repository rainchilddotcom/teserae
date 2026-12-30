# Making a release

GitHub tests every push, and keeps the built game for 14 days at the bottom of the run's page under **Actions**. Pushing a version tag also puts that version on the game's page and offers it as a download. The number is shown under **Desk → About Rainchild**.

```
npm version 1.0.0-rc.1   # a trial release; it goes on the page too
npm version 1.0.0        # a release
git push --follow-tags
```

`npm version` changes `package.json`, commits it and makes the tag, so commit everything else first. After 1.0.0 the numbers mean:

- **2.0.0:** the game plays differently by default
- **1.1.0:** something new
- **1.0.1:** something fixed

## Setting up the repository

This is needed once, after the repository is made public:

1. **Settings → Pages → Source:** choose **GitHub Actions**.
2. **Settings → Environments → github-pages:** under deployment branches and tags, add a **tag** rule, `v*`. Otherwise GitHub may only accept releases from the main branch.
3. **Settings → Actions → General:**
   - Require approval for **all external contributors** before their pull requests run anything.
   - Tick **Require actions to be pinned to a full-length commit SHA**.
   - Under workflow permissions, keep the read-only choice, and leave **Allow GitHub Actions to create and approve pull requests** off.

## Pull requests

Before approving a run or merging, read what a pull request changes in `.github/`, `package.json`, `tools/` and `tests/`. Those run as programs, on GitHub and then on your own computer.
