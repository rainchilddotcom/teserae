# Making a release

GitHub tests every pull request, and `main` after each merge. It keeps the built game for 14 days at the bottom of the run's page under **Actions**, except for pull requests from other people's copies of the project. Merging a release pull request also puts that version on the game's page, tags it and offers it as a download. The number is shown under **Desk → About Rainchild**.

1. On `main`, up to date with GitHub:

   ```
   npm run release -- 1.0.1
   ```

   For a trial release, use a number like `1.1.0-rc.1`. It goes on the page too.

   It counts the AI tokens for the story page, changes the number, runs the tests, shows what is new and asks for a description, which goes at the top of the release page. Nothing is sent until you type yes. Do this on the computer with Claude Code's logs, because GitHub cannot count the tokens.
2. It opens a page on GitHub with everything filled in. Create the pull request, and check it.
3. Merge it. **That publishes it.** Watch it under [Actions](https://github.com/rainchilddotcom/teserae/actions). If something fails there, run it again from the same page: the tag is made last. If it needs a fix, merge that, then reword the description in `RELEASE.md` with another pull request: only a change to that file starts a release.

If you change your mind, close the pull request and delete its branch. To change the description, edit `RELEASE.md` in the pull request, but leave its first line alone.

Only `main` can be released, or for emergencies a branch whose name starts with `hotfix-`. Merge that into `main` afterwards.

After 1.0.0 the numbers mean:

- **2.0.0:** the game plays differently by default
- **1.1.0:** something new
- **1.0.1:** something fixed

## Setting up the repository

This is needed once, after the repository is made public:

1. **Settings → Pages → Source:** choose **GitHub Actions**.
2. **Settings → Environments → github-pages:** under deployment branches and tags, allow the **branches** `main` and `hotfix-*`. Releases are published from there.
3. **Settings → Actions → General:**
   - Require approval for **all external contributors** before their pull requests run anything.
   - Tick **Require actions to be pinned to a full-length commit SHA**.
   - Under workflow permissions, keep the read-only choice, and leave **Allow GitHub Actions to create and approve pull requests** off.

## Pull requests

Before approving a run or merging, read what a pull request changes in `.github/`, `package.json`, `tools/` and `tests/`. Those run as programs, on GitHub and then on your own computer. Be as careful with `RELEASE.md`: with a new number in `package.json` to match, merging it publishes a version.
